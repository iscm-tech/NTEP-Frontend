import { useState, useEffect, useRef, useContext } from "react";
import { Layer, Source, useMap } from "react-map-gl";
import * as turf from "@turf/turf";
import booleanIntersects from "@turf/boolean-intersects";
import { toast, useToast } from "@/hooks/use-toast";
import "mapbox-gl";
import { MapMouseEvent } from "mapbox-gl";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";

// Assets

// Utils
import { SiteChosenContext } from "../../../SiteSelection/SiteSelection";
import {
  CaseBuildinguseValues,
  SourceID,
  viewModeArr,
  viewModeCons,
} from "../../../../constants";
import { EditModeData, ViewModeContext } from "../../Details";
import scenarioServices from "@/services/data/scenario.services";
import buildingServices from "@/services/data/layers/building.services";
import {
  BuildingCollectionType,
  BuildingsCollectionSchema,
} from "@/schemas/layers/buidlings.schema";
import {
  FeatureSchema,
  FeatureType,
  PolygonFeatureType,
  PolygonGeometry,
} from "@/schemas/geojson.schema";

// Components
import { ImageList, ImageListItem } from "@mui/material";
import InfoTable from "../../../../components/InfoTable/InfoTable";
import AnnotationTable from "../../../../components/AnnotationTable/AnnotationTable";
import AccordionCustom from "../../../../components/AccordionCustom/AccordionCustom";
import RadioGroups from "../../../../components/RadioGroups/RadioGroups";
import SliderCustom from "../../../../components/SliderCustom/SliderCustom";
import ChartCustom from "../../../../components/ChartCustom/ChartCustom";
import SpeedDialCustom from "../../../../components/SpeedDialCustom/SpeedDialCustom";
import LottieIcon from "../../../../components/LottieIcon/LottieIcon";
import PhotoSlide from "../../../../components/PhotoSlide/PhotoSlide";

type chartDataType = {
  typeChart: string;
  title: string;
  labels: string[];
  datasets: [{ backgroundColor: string[]; data: number[] }];
  legend: {
    labels: {
      pointStyle: "circle";
      usePointStyle: boolean;
      boxWidth: number;
      boxHeight: number;
    };
    opts: {
      position: string;
    };
  };
};

const Buildinguse = () => {
  const { siteChosen } = useContext(SiteChosenContext);

  const { viewMode } = useContext(ViewModeContext);
  const { scenarioChosen } = useContext(EditModeData);

  const tableMaxWidth = 200,
    tableMaxHeight = 250;

  const mouseDivRef = useRef<HTMLDivElement>(null);
  const { map } = useMap();

  const [infoTablePosition, setInfoTablePosition] = useState<{
    px: { position: string; value: string };
    py: { position: string; value: string };
  } | null>(null);
  const [showTable, setShowTable] = useState(false);
  const [infoTable, setInfoTable] = useState<
    {
      title: string;
      content: string;
    }[]
  >([]);
  const [buildingIntersection, setBuildingIntersection] =
    useState<BuildingCollectionType | null>(null);
  const [buildinguseStatistic, setBuildinguseStatistic] =
    useState<chartDataType | null>(null);

  const [filterBuilding, setFilterBuilding] = useState(null);
  const [polygonChosen, setPolygonChosen] =
    useState<FeatureType<PolygonFeatureType> | null>(null);

  const [gallery, setGallery] = useState(null);
  const [showGallery, setShowGallery] = useState(false);

  // REACT QUERIES
  const buildinguseData = useQuery({
    queryKey: ["buildinguseData", scenarioChosen?.id ?? ""],
    queryFn: async () => {
      if (!scenarioChosen?.id) {
        throw {
          message: "Invalid Scenario",
        };
      }

      const { data, message } = (
        await buildingServices.getAllBuildings(scenarioChosen.id)
      ).data;

      toast({
        title: message,
        duration: 2500,
      });

      return data;
    },
    enabled: !!(scenarioChosen && scenarioChosen.id > 0),
    refetchOnMount: false,
  });

  useEffect(() => {
    if (!map) return;

    function controlInfoTable(e: MapMouseEvent) {
      const hoveredFeatureProperties = e.features?.length
        ? e.features[0]?.properties
        : null;

      setShowTable(true);
      setInfoTable([
        {
          title: "Building use",
          content: hoveredFeatureProperties
            ? hoveredFeatureProperties.function
            : "unknown",
        },
        {
          title: "Height",
          content: hoveredFeatureProperties
            ? hoveredFeatureProperties.height + "m"
            : "unknown",
        },
      ]);

      const screenX = screen.width,
        screenY = screen.height;

      let clientX = e.originalEvent.clientX,
        clientY = e.originalEvent.clientY,
        positionX = "left",
        positionY = "top",
        valueX = 20,
        valueY = 20;

      if (clientY + tableMaxHeight + 50 > screenY) {
        positionY = "bottom";
        valueY = 0;
      }

      if (clientX + tableMaxWidth + 50 > screenX) {
        positionX = "right";
        valueY = 0;
      }

      if (mouseDivRef.current) {
        mouseDivRef.current.style.top = clientY + "px";
        mouseDivRef.current.style.left = clientX + "px";
      }

      setInfoTablePosition({
        px: { position: positionX, value: valueX + "px" },
        py: { position: positionY, value: valueY + "px" },
      });
    }

    function reset() {
      if (!map) return;

      setShowTable(false);
      setInfoTablePosition(null);
      map.getMap().doubleClickZoom.enable();
      map.getCanvas().style.cursor = "grab";
    }

    function changePointer() {
      if (!map) return;
      map.getMap().doubleClickZoom.disable();
      map.getCanvas().style.cursor = "pointer";
    }

    map.on("mouseenter", "buildinguse_selection", changePointer);
    map.on("mousemove", "buildinguse_selection", controlInfoTable);
    map.on("mouseleave", "buildinguse_selection", reset);

    return () => {
      map.off("mousemove", "buildinguse_selection", controlInfoTable);
      map.off("mouseleave", "buildinguse_selection", reset);
      map.off("mouseenter", "buildinguse_selection", changePointer);
    };
  }, [map]);

  // Before drawing building, filtering all building outside the selected area boundary
  useEffect(() => {
    if (!map) return;

    function handleChosenBuilding(e: MapMouseEvent) {
      if (!e.features?.length) return;

      if (
        !e.features.length &&
        e.features[0].properties?.id == polygonChosen?.properties.id
      ) {
        setPolygonChosen(null);
      } else {
        const parse = FeatureSchema(PolygonGeometry).safeParse(e.features[0]);

        if (parse.error) {
          throw new Error("Invalid Polygon Feature");
        }

        setPolygonChosen(parse.data);
      }
    }

    map.on("dblclick", "buildinguse_selection", handleChosenBuilding);

    if (siteChosen && buildinguseData.data) {
      let intersectBuildingGeos = buildinguseData.data.features.filter(
        (buildingGeo) => {
          return booleanIntersects(buildingGeo, siteChosen);
        },
      );
      const parse = BuildingsCollectionSchema.safeParse({
        type: "FeatureCollection",
        features: intersectBuildingGeos,
      });

      if (!parse.success) {
        toast({ title: parse.error.message, duration: 2500 });
        return;
      } else {
        setBuildingIntersection(parse.data);
      }
    }

    return () => {
      map.off("dblclick", "buildinguse_selection", handleChosenBuilding);
    };
  }, [siteChosen, polygonChosen, buildinguseData.data]);

  // async function getViewpointsGallery(viewpoint_id) {
  //   setShowGallery(true);
  //   console.log(
  //     `${params.area}/media/${siteChosen.properties.id}/viewpoints/${scenarioChosen.name}/${viewpoint_id}`,
  //     scenarioChosen,
  //   );
  //   let ref = getRef(
  //     `${params.area}/media/${siteChosen.properties.id}/viewpoints/${scenarioChosen.name}/${viewpoint_id}`,
  //   );
  //   const items = await listChilds(ref);
  //   const gallery = [];
  //   for (let item of items) {
  //     const url = await getDownloadUrl(item);
  //     const meta = await getMeta(item);
  //     if (meta.contentType.includes("image")) gallery.push(url);
  //   }
  //   console.log(gallery, "wwwwww");
  //   setGallery(gallery);
  // }

  // useEffect(() => {
  //   async function handleShowViewpoint(e) {
  //     await getViewpointsGallery(e.features[0].id);
  //   }

  //   if (viewMode !== viewModeCons.edit) {
  //     map.on("contextmenu", "viewpoints", handleShowViewpoint);
  //   } else {
  //     map.off("contextmenu", "viewpoints", handleShowViewpoint);
  //   }

  //   return () => {
  //     map.off("contextmenu", "viewpoints", handleShowViewpoint);
  //   };
  // }, [site, viewMode]);

  useEffect(() => {
    const dataChart: chartDataType = {
      typeChart: "pie",
      title: "Proportaion of buildinguse functions",
      labels: [],
      datasets: [{ backgroundColor: [], data: [] }],
      legend: {
        labels: {
          pointStyle: "circle",
          usePointStyle: true,
          boxWidth: 8,
          boxHeight: 8,
        },
        opts: {
          position: "right",
        },
      },
    };

    const labelColorMap: Record<string, string> = {};

    for (let i = 0; i < CaseBuildinguseValues.length; i += 2) {
      const label = CaseBuildinguseValues[i],
        color = CaseBuildinguseValues[i + 1];

      labelColorMap[label] = color;
    }

    const countMap: Record<string, number> = {};

    if (buildingIntersection) {
      buildingIntersection.features.forEach((feature) => {
        const functionName = feature.properties?.function as string | undefined;

        if (!functionName) return;
        if (labelColorMap[functionName]) {
          countMap[functionName] = (countMap[functionName] ?? 0) + 1;
        }
      });

      const labels = Object.keys(countMap);
      const values = labels.map((label) => countMap[label]);
      const colors = labels.map((label) => labelColorMap[label]);

      dataChart.labels = labels;
      dataChart.datasets[0].backgroundColor = colors;
      dataChart.datasets[0].data = values;

      setBuildinguseStatistic(dataChart);
    }
  }, [buildingIntersection]);

  useEffect(() => {
    setPolygonChosen(null);
    setFilterBuilding(null);
  }, [viewMode]);

  return (
    <>
      {buildingIntersection && (
        <Source
          type="geojson"
          data={buildingIntersection}
          generateId={true}
          promoteId="id"
          id={SourceID.buildinguse}
        >
          <Layer
            id="grid"
            type="fill"
            paint={{
              // "fill-outline-color": "black",
              // "fill-outline-color-transition": { duration: 300 },
              "fill-color": "transparent",
            }}
            filter={
              filterBuilding
                ? ["==", "function", filterBuilding]
                : ["!=", "function", ""]
            }
          />
          <Layer
            id="buildinguse_selection"
            type="fill-extrusion"
            paint={{
              "fill-extrusion-color": [
                "match",
                ["coalesce", ["get", "function"], "null"],
                ...CaseBuildinguseValues,
                // Other Values
                "rgba(255, 196, 54, 0.3)",
              ],
              "fill-extrusion-height": [
                "case",
                [">=", ["to-number", ["get", "height"]], 1],
                ["to-number", ["get", "height"]],
                -1,
              ],
            }}
            filter={
              filterBuilding
                ? ["==", "function", filterBuilding]
                : ["!=", "function", ""]
            }
          />
          {/* {polygonChosen && (
            <>
              <Source
                type="geojson"
                data={viewpointsData[site]}
                generateId={true}
                promoteId="id"
                id={SourceID.viewpoints}
              >
                <Layer
                  id="viewpoints"
                  type="circle"
                  paint={{
                    "circle-color": "#FBB03B",
                    "circle-stroke-color": "white",
                    "circle-stroke-width": 2,
                  }}
                  filter={[
                    "==",
                    ["get", "id_build"],
                    polygonChosen.properties.id,
                  ]}
                />
              </Source>
              <Source type="geojson" data={polygonChosen}>
                <Layer
                  type="fill"
                  beforeId="viewpoints"
                  paint={{
                    "fill-color": "black",
                    "fill-opacity": 0.3,
                  }}
                  filter={
                    filterBuilding
                      ? ["==", ["get", "Buildsused"], filterBuilding]
                      : ["!=", ["get", "Buildsused"], null]
                  }
                />
                <Layer
                  type="line"
                  paint={{
                    "line-color": "#2A7D92",
                    "line-width": 2,
                  }}
                  filter={
                    filterBuilding
                      ? ["==", ["get", "Buildsused"], filterBuilding]
                      : ["!=", ["get", "Buildsused"], null]
                  }
                />
              </Source>
            </>
          )} */}
        </Source>
      )}

      {buildinguseStatistic && viewMode !== viewModeArr[viewModeCons.edit] && (
        <div className="fixed bottom-0 left-8">
          <ChartCustom chartData={buildinguseStatistic} />
        </div>
      )}

      <div className="fixed" ref={mouseDivRef}>
        {showTable && infoTablePosition && (
          <InfoTable
            infoList={infoTable}
            cx={infoTablePosition.px}
            cy={infoTablePosition.py}
          />
        )}
      </div>

      <div
        className="fixed bottom-14"
        style={{
          left: viewMode !== viewModeArr[viewModeCons.edit] ? "unset" : "24px",
          right: viewMode !== viewModeArr[viewModeCons.edit] ? "24px" : "unset",
        }}
      >
        <AnnotationTable
          items={CaseBuildinguseValues}
          filter={filterBuilding}
          setFilter={setFilterBuilding}
        />
      </div>

      {/* {viewMode === viewModeCons.edit && (
        <Editor
          site={site}
          handleChangeChosenBuilding={setPolygonChosen}
          chartData={buildinguseStatistic}
        />
      )} */}

      {showGallery && gallery && (
        <PhotoSlide
          gallery={gallery}
          onCloseHandler={() => {
            setGallery(null);
            setShowGallery(false);
          }}
        />
      )}
    </>
  );
};

export default Buildinguse;
