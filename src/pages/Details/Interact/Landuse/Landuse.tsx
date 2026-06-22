import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Layer, Source, useMap } from "react-map-gl";
import * as turf from "@turf/turf";
import "mapbox-gl";

// Assets

import "./style.css";

// Data
import { SiteChosenContext } from "../../../SiteSelection/SiteSelection";
import {
  CaseLanduseValues,
  SourceID,
  viewModeArr,
  viewModeCons,
} from "../../../../constants/index";
import { EditModeData, ViewModeContext } from "../../Details";

// Services

// Components
import InfoTable from "../../../../components/InfoTable/InfoTable";
import AnnotationTable from "../../../../components/AnnotationTable/AnnotationTable";
import ChartCustom from "../../../../components/ChartCustom/ChartCustom";
import Editor from "./Editor";

import { MapMouseEvent } from "mapbox-gl";
import { useQuery } from "@tanstack/react-query";
import landuseServices from "@/services/data/layers/landuse.services";
import { useToast } from "@/hooks/use-toast";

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

const Landuse = () => {
  const { siteChosen } = useContext(SiteChosenContext);
  const { viewMode } = useContext(ViewModeContext);
  const { scenarioChosen } = useContext(EditModeData);

  const tableMaxWidth = 300,
    tableMaxHeight = 350;

  const mouseDivRef = useRef<HTMLDivElement>(null);
  const { map } = useMap();
  const { toast } = useToast();

  const [infoTablePosition, setInfoTablePosition] = useState<{
    px: { position: string; value: string };
    py: { position: string; value: string };
  } | null>(null);
  const [showTable, setShowTable] = useState(false);
  const [infoTable, setInfoTable] = useState<
    { title: string; content: string }[]
  >([]);
  const [landuseStatistic, setLanduseStatistic] =
    useState<chartDataType | null>(null);
  const [filterLand, setFilterLand] = useState(null);

  const landuseData = useQuery({
    queryKey: ["landuseData", scenarioChosen?.id ?? ""],
    queryFn: async () => {
      if (!scenarioChosen?.id) {
        throw {
          message: "Invalid scenario",
        };
      }

      const { data, message } = (
        await landuseServices.getAllLanduse(scenarioChosen.id)
      ).data;

      toast({
        title: message,
        duration: 1500,
      });

      return data;
    },
    enabled: !!(scenarioChosen && scenarioChosen.id > 0),
    refetchOnMount: false,
  });

  useEffect(() => {
    if (!map) return;

    // Handling show info tag when hover on layer (land polygon)
    function controlInfoTable(e: MapMouseEvent) {
      const hoveredFeature = e.features?.length ? e.features[0] : null;

      setShowTable(true);
      setInfoTable([
        {
          title: "Landuse",
          content:
            hoveredFeature && hoveredFeature.properties?.function
              ? hoveredFeature.properties.function
              : "unknown",
        },
        {
          title: "Area",
          content: (
            <div>
              {hoveredFeature ? turf.round(turf.area(hoveredFeature), 5) : "--"}
              m&sup2;
            </div>
          ),
        },
      ]);

      // Calculate the info tag position following client's mouse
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

    // Hide tag
    function reset() {
      setShowTable(false);
      setInfoTablePosition(null);
    }

    map.on("mousemove", "landuse_selection", controlInfoTable);
    map.on("mouseleave", "landuse_selection", reset);

    return () => {
      map.off("mousemove", "landuse_selection", controlInfoTable);
      map.off("mouseleave", "landuse_selection", reset);
    };
  }, []);

  // Handle Chart
  useEffect(() => {
    const dataChart: chartDataType = {
      typeChart: "pie",
      title: "Proportaion of landuse functions",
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

    for (let i = 0; i < CaseLanduseValues.length; i += 2) {
      const label = CaseLanduseValues[i],
        color = CaseLanduseValues[i + 1];

      labelColorMap[label] = color;
    }

    const countMap: Record<string, number> = {};

    if (landuseData.data) {
      landuseData.data.features.forEach((feature) => {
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

      setLanduseStatistic(dataChart);
    }
  }, [landuseData.data]);

  return (
    <>
      {landuseData.data && (
        <Source
          type="geojson"
          data={landuseData.data}
          id="landuse"
          generateId={true}
          promoteId="id"
        >
          <Layer
            id="landuse_selection"
            type="fill"
            paint={{
              "fill-outline-color": "black",
              // color the polygon based on Landuse value
              "fill-color": [
                "match",
                ["get", "function"],
                ...CaseLanduseValues,
                // Other Values
                "rgba(255, 196, 54, 0.3)",
              ],
              "fill-opacity": [
                "case",
                ["boolean", ["feature-state", "click"], false],
                0.8,
                1,
              ],
            }}
            // filter the polygon based on Landuse value
            filter={
              filterLand
                ? ["==", "function", filterLand]
                : ["!=", "function", ""]
            }
          />
        </Source>
      )}

      {landuseStatistic && viewMode !== viewModeArr[viewModeCons.edit] && (
        <div className="fixed bottom-0 left-8">
          <ChartCustom chartData={landuseStatistic} />
        </div>
      )}

      <div className="fixed" ref={mouseDivRef}>
        {infoTablePosition && (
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
          items={CaseLanduseValues}
          filter={filterLand}
          setFilter={setFilterLand}
        />
      </div>

      {/* {viewMode === viewModeArr[viewModeCons.edit] && (
        <Editor
        // site={site}
        // handleChangeChosenLanduse={setPolygonChosen}
        // chartData={landuseStatistic}
        />
      )} */}
    </>
  );
};

export default Landuse;
