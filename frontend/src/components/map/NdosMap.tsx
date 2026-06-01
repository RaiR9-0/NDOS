"use client";
/**
 * NDOS — Mapa 3D Interactivo con CesiumJS + Resium
 * Visualiza nodos, enlaces y fibra sobre terreno 3D.
 */
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ndosApi } from "@/lib/api";
import { useMapStore } from "@/store/ndos.store";

// CesiumJS se carga dinámicamente para evitar SSR
let Cesium: any;
let CesiumViewer: any;

const NODE_COLORS: Record<string, string> = {
  site:          "#34d399",
  tower:         "#34d399",
  router:        "#60a5fa",
  switch:        "#818cf8",
  access_point:  "#a78bfa",
  radio:         "#c084fc",
  olt:           "#f59e0b",
  onu:           "#fbbf24",
  server:        "#94a3b8",
  nap_box:       "#fb923c",
  odf:           "#f97316",
  backbone:      "#f87171",
  client_corp:   "#e879f9",
  camera:        "#22d3ee",
  ups:           "#4ade80",
  rack:          "#64748b",
  other:         "#cbd5e1",
};

const LINK_COLORS: Record<string, string> = {
  fiber:    "#f59e0b",
  wireless: "#60a5fa",
  backbone: "#f87171",
  copper:   "#a78bfa",
  secondary:"#94a3b8",
};

export default function NdosMap() {
  const viewerRef = useRef<HTMLDivElement>(null);
  const cesiumViewer = useRef<any>(null);
  const { selectNode, layers, searchQuery } = useMapStore();
  const [cesiumReady, setCesiumReady] = useState(false);

  // Datos del backend
  const { data: nodes } = useQuery({
    queryKey: ["nodes"],
    queryFn: () => ndosApi.getNodes({ limit: 2000 }).then((r) => r.data),
    refetchInterval: 60_000,
  });

  const { data: links } = useQuery({
    queryKey: ["links"],
    queryFn: () => ndosApi.getLinks().then((r) => r.data),
  });

  // Inicializar Cesium
  useEffect(() => {
    if (!viewerRef.current || cesiumViewer.current) return;

    const initCesium = async () => {
      const cesiumModule = await import("cesium");
      Cesium = cesiumModule;

      Cesium.Ion.defaultAccessToken =
        process.env.NEXT_PUBLIC_CESIUM_TOKEN || "";

      const viewer = new Cesium.Viewer(viewerRef.current, {
        terrainProvider: await Cesium.createWorldTerrainAsync(),
        animation: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        navigationHelpButton: false,
        skyAtmosphere: new Cesium.SkyAtmosphere(),
      });

      // Tema oscuro
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#0f172a");
      viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#1e293b");
      viewer.scene.globe.enableLighting = true;

      cesiumViewer.current = viewer;
      CesiumViewer = viewer;
      setCesiumReady(true);

      // Clic en entidad
      viewer.screenSpaceEventHandler.setInputAction((event: any) => {
        const picked = viewer.scene.pick(event.position);
        if (Cesium.defined(picked) && picked.id?.properties?.nodeId) {
          selectNode(picked.id.properties.nodeId.getValue());
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    };

    initCesium();
    return () => cesiumViewer.current?.destroy();
  }, []);

  // Renderizar nodos
  useEffect(() => {
    if (!cesiumReady || !nodes || !Cesium || !CesiumViewer) return;

    // Limpiar entidades anteriores
    CesiumViewer.entities.removeAll();

    const activeLayers = layers.filter((l) => l.enabled).map((l) => l.id);
    const filter = searchQuery.toLowerCase();

    nodes
      .filter((n: any) => {
        if (filter && !n.name.toLowerCase().includes(filter)) return false;
        if (n.type === "site" || n.type === "tower") return activeLayers.includes("sites");
        if (n.type === "client_corp") return activeLayers.includes("clients");
        return true;
      })
      .forEach((node: any) => {
        if (!node.lat || !node.lng) return;

        const color = Cesium.Color.fromCssColorString(
          NODE_COLORS[node.type] || "#cbd5e1"
        );

        CesiumViewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(
            node.lng,
            node.lat,
            (node.altitude_m || 0) + 10
          ),
          point: {
            pixelSize: 14,
            color,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            scaleByDistance: new Cesium.NearFarScalar(100, 2, 5_000_000, 0.5),
          },
          label: {
            text: node.name,
            font: "12px Arial",
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, -22),
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 50_000),
          },
          properties: {
            nodeId: node.id,
            nodeType: node.type,
          },
        });
      });
  }, [nodes, cesiumReady, layers, searchQuery]);

  // Renderizar enlaces
  useEffect(() => {
    if (!cesiumReady || !links || !nodes || !Cesium || !CesiumViewer) return;

    const nodeMap = new Map(nodes.map((n: any) => [n.id, n]));
    const activeLayers = layers.filter((l) => l.enabled).map((l) => l.id);

    links
      .filter((l: any) => activeLayers.includes(l.type))
      .forEach((link: any) => {
        const a = nodeMap.get(link.node_a_id);
        const b = nodeMap.get(link.node_b_id);
        if (!a?.lat || !b?.lat) return;

        const color = Cesium.Color.fromCssColorString(
          LINK_COLORS[link.type] || "#94a3b8"
        ).withAlpha(0.75);

        CesiumViewer.entities.add({
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArrayHeights([
              a.lng, a.lat, (a.altitude_m || 0) + 10,
              b.lng, b.lat, (b.altitude_m || 0) + 10,
            ]),
            width: link.type === "backbone" ? 4 : 2,
            material: new Cesium.PolylineGlowMaterialProperty({
              glowPower: 0.2,
              color,
            }),
          },
        });
      });
  }, [links, nodes, cesiumReady, layers]);

  return (
    <div className="relative w-full h-full">
      {/* Contenedor Cesium */}
      <div ref={viewerRef} className="w-full h-full" />

      {/* Overlay de carga */}
      {!cesiumReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-300 text-sm">Cargando mapa 3D…</p>
          </div>
        </div>
      )}
    </div>
  );
}
