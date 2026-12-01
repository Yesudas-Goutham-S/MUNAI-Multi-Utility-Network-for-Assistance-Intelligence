import networkx as nx

from app.models.schemas import Community, GeoPoint, RoadSegment


def build_road_graph(road_segments: list[RoadSegment]) -> nx.Graph:
    """Build weighted NetworkX graph reflecting accessibility, flood risk, and uncertainty."""
    graph = nx.Graph()
    for seg in road_segments:
        graph.add_node(seg.from_node)
        graph.add_node(seg.to_node)
        if seg.status == "blocked" or seg.simulated_closed:
            continue
        penalty = 1.0 + (2.0 * seg.flood_risk) + (1.2 * seg.uncertainty_score)
        effective_cost = seg.length_m * penalty
        graph.add_edge(
            seg.from_node,
            seg.to_node,
            road_id=seg.id,
            length_m=seg.length_m,
            effective_cost=effective_cost,
            status=seg.status,
            uncertainty_score=seg.uncertainty_score,
            coordinates=seg.coordinates,
        )
    return graph


def _path_to_coords(graph: nx.Graph, node_path: list[str]) -> list[GeoPoint]:
    coords: list[GeoPoint] = []
    for u, v in zip(node_path, node_path[1:]):
        edge_data = graph.get_edge_data(u, v)
        if not edge_data:
            continue
        seg_coords: list[GeoPoint] = edge_data["coordinates"]
        # Orient segment coordinates from u -> v cleanly
        if coords:
            last = coords[-1]
            d_start = (last.lat - seg_coords[0].lat) ** 2 + (last.lng - seg_coords[0].lng) ** 2
            d_end = (last.lat - seg_coords[-1].lat) ** 2 + (last.lng - seg_coords[-1].lng) ** 2
            ordered = seg_coords if d_start <= d_end else list(reversed(seg_coords))
            coords.extend(ordered)
        else:
            coords.extend(seg_coords)
    return coords


def evaluate_network_and_communities(
    road_segments: list[RoadSegment], communities: list[Community]
) -> tuple[float, int, list[Community]]:
    """Run actual NetworkX shortest-path & connectivity analysis for all communities."""
    if not road_segments:
        return 0.0, len(communities), communities

    graph = build_road_graph(road_segments)
    hubs = [c for c in communities if c.category in ("shelter", "clinic", "staging_hub")]
    hub_nodes = {c.nearest_node: c.name for c in hubs}

    updated: list[Community] = []
    isolated_count = 0

    for com in communities:
        if com.nearest_node in hub_nodes and com.category in ("shelter", "clinic", "staging_hub"):
            com.access_status = "reachable"
            com.isolation_risk = 0.1
            com.nearest_hospital_or_shelter = com.name
            com.distance_to_hub_m = 0.0
            com.shortest_path_nodes = [com.nearest_node]
            com.primary_route_coords = []
            com.alternative_route_coords = []
            updated.append(com)
            continue

        best_path: list[str] | None = None
        best_cost = float("inf")
        best_dist = 0.0
        best_hub_name = None
        alt_coords: list[GeoPoint] = []

        for hub_node, hub_name in hub_nodes.items():
            try:
                path = nx.shortest_path(
                    graph, source=com.nearest_node, target=hub_node, weight="effective_cost"
                )
                cost = nx.path_weight(graph, path, weight="effective_cost")
                dist = sum(graph[u][v]["length_m"] for u, v in zip(path, path[1:]))
                if cost < best_cost:
                    best_cost = cost
                    best_path = path
                    best_dist = dist
                    best_hub_name = hub_name
            except nx.NetworkXNoPath:
                continue

        if best_path is None:
            com.access_status = "cut_off"
            com.isolation_risk = 1.0
            com.nearest_hospital_or_shelter = "None reachable"
            com.distance_to_hub_m = None
            com.shortest_path_nodes = []
            com.primary_route_coords = []
            com.alternative_route_coords = []
            isolated_count += 1
        else:
            edge_statuses = [graph[u][v]["status"] for u, v in zip(best_path, best_path[1:])]
            avg_unc = sum(
                graph[u][v]["uncertainty_score"] for u, v in zip(best_path, best_path[1:])
            ) / max(1, len(best_path) - 1)

            if "uncertain" in edge_statuses or avg_unc >= 0.65:
                com.access_status = "uncertain"
                com.isolation_risk = round(min(0.9, 0.45 + 0.45 * avg_unc), 2)
                isolated_count += 1
            elif "restricted" in edge_statuses or len(best_path) >= 4:
                com.access_status = "degraded"
                com.isolation_risk = round(min(0.8, 0.30 + 0.1 * len(best_path)), 2)
            else:
                com.access_status = "reachable"
                com.isolation_risk = 0.18

            com.nearest_hospital_or_shelter = best_hub_name
            com.distance_to_hub_m = round(best_dist, 1)
            com.shortest_path_nodes = best_path
            com.primary_route_coords = _path_to_coords(graph, best_path)

            # Attempt to compute an alternative route by removing the first edge of best_path
            if len(best_path) >= 2 and best_path[-1] in hub_nodes:
                alt_graph = graph.copy()
                alt_graph.remove_edge(best_path[0], best_path[1])
                try:
                    alt_path = nx.shortest_path(
                        alt_graph,
                        source=com.nearest_node,
                        target=best_path[-1],
                        weight="effective_cost",
                    )
                    alt_coords = _path_to_coords(alt_graph, alt_path)
                except nx.NetworkXNoPath:
                    alt_coords = []
            com.alternative_route_coords = alt_coords

        updated.append(com)

    all_nodes = {seg.from_node for seg in road_segments} | {seg.to_node for seg in road_segments}
    if graph.number_of_edges() == 0 or not all_nodes:
        connectivity = 0.0
    else:
        largest_cc = max(nx.connected_components(graph), key=len)
        structural_ratio = len(largest_cc) / len(all_nodes)
        open_ratio = sum(
            1 for s in road_segments if not s.simulated_closed and s.status != "blocked"
        ) / len(road_segments)
        connectivity = round(min(1.0, 0.55 * structural_ratio + 0.45 * open_ratio), 3)

    return connectivity, isolated_count, updated
