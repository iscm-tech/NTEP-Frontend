import { MouseEvent, useContext, useEffect, useRef, useState } from "react";
import { Layer, Source, useMap } from "react-map-gl";
import $ from "jquery";
import { toast, useToast } from "@/hooks/use-toast";

// Utils
import { SiteChosenContext } from "../../../SiteSelection/SiteSelection";
import { EditModeData, ViewModeContext } from "../../Details";
import {
  CaseActivitiesValues,
  SourceID,
  viewModeArr,
  viewModeCons,
} from "../../../../constants";

// Assets
import "./Activities.css";
import reload from "../../../../assets/images/reload.json";
import settings from "../../../../assets/images/settings.json";

// Utils

// Components
import { ImageList, ImageListItem } from "@mui/material";
import AnnotationTable from "../../../../components/AnnotationTable/AnnotationTable";
import InfoTable from "../../../../components/InfoTable/InfoTable";
import EditSideBar from "../../../../components/EditSideBar/EditSideBar";
import AccordionCustom from "../../../../components/AccordionCustom/AccordionCustom";
import RadioGroups from "../../../../components/RadioGroups/RadioGroups";
import TextFieldCustom from "../../../../components/TextFieldCustom/TextFieldCustom";
import LottieIcon from "../../../../components/LottieIcon/LottieIcon";
import SpeedDialCustom from "../../../../components/SpeedDialCustom/SpeedDialCustom";
import { useQuery } from "@tanstack/react-query";
import activityServices from "@/services/data/layers/activity.services";
import { AxiosError } from "axios";
import { GeoJSONSource, MapMouseEvent } from "mapbox-gl";
import { ActivitiesPointCollectionType } from "@/schemas/layers/activityPoint.schema";

const Activities = () => {
  const { viewMode } = useContext(ViewModeContext);
  const { scenarioChosen } = useContext(EditModeData);
  const { siteChosen } = useContext(SiteChosenContext);

  const tableMaxWidth = 200,
    tableMaxHeight = 250;

  const mouseDivRef = useRef<HTMLDivElement | null>(null);
  const { map } = useMap();

  const [pointData, setPointData] =
    useState<ActivitiesPointCollectionType | null>(null);
  const [filterActivities, setFilterActivities] = useState(null);
  const [filterTime, setFilterTime] = useState<{
    time: string;
    informal: boolean;
  } | null>(null);
  const [infoTablePosition, setInfoTablePosition] = useState<{
    px: { position: string; value: string };
    py: { position: string; value: string };
  } | null>(null);
  const [infoTable, setInfoTable] = useState<
    { title: string; content: string }[]
  >([]);
  const [showTable, setShowTable] = useState(false);

  const activitiesPointData = useQuery({
    queryKey: ["activitiesData", scenarioChosen?.id ?? ""],
    queryFn: async () => {
      if (!scenarioChosen?.id) {
        throw {
          message: "Invalid Scenario",
        };
      }

      const { data, message } = (
        await activityServices.getAllActivityPoints(scenarioChosen.id)
      ).data;

      toast({
        title: message,
        duration: 1500,
      });

      setPointData(data);

      return data;
    },
    enabled: !!(scenarioChosen && scenarioChosen.id > 0),
    refetchOnMount: false,
  });

  useEffect(() => {
    if (!map) return;

    function controlInfoTable(e: MapMouseEvent) {
      const hoveredFeature = e.features?.length ? e.features[0] : null;

      setShowTable(true);
      setInfoTable([
        {
          title: "Activity",
          content:
            hoveredFeature && hoveredFeature.properties
              ? hoveredFeature?.properties.activity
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
      setShowTable(false);
      setInfoTablePosition(null);
      if (!map) return;
      map.getCanvas().style.cursor = "grab";
    }

    map.on("mouseenter", "activities_point", () => {
      map.getCanvas().style.cursor = "pointer";
    });

    map.on("mousemove", "activities_point", controlInfoTable);
    map.on("mouseleave", "activities_point", reset);

    // return () => {
    //   map.off("mousemove", "activities_point", controlInfoTable);
    //   map.off("mouseleave", "activities_point", reset);
    // };
  });

  // Highlighting the row in time table which is selected by clicking
  const handleFilterTime = (
    e: MouseEvent,
    time: { time: string; informal: boolean },
  ) => {
    if ($(e.target).hasClass("active")) {
      $(e.target).toggleClass("active");
      setFilterTime(null);
      return;
    }
    $(".filter-table td.active").removeClass("active");
    $(e.target).addClass("active");
    setFilterTime(time);
  };

  function handleOnFilterData() {
    if (!activitiesPointData.data) return;

    let f = activitiesPointData.data.features.filter(({ properties }) => {
      return (
        (filterActivities
          ? properties.activity == filterActivities
          : properties.activity != null) &&
        (filterTime
          ? String(properties.time).indexOf(filterTime.time) >= 0
          : properties.time != null) &&
        (filterTime
          ? properties.informal == filterTime.informal
          : properties.informal != null)
      );
    });
    setPointData({ ...activitiesPointData.data, features: f });
  }

  // function updatePoint(newPoint: ActivitiesType) {
  //   // Deep copy from pointData object
  //   let data: ActivitiesPointCollectionType = JSON.parse(
  //     JSON.stringify(activitiesPointData.data),
  //   );
  //   let temp = data.features.filter(
  //     (point) => point.properties.id !== newPoint.properties.id,
  //   );
  //   data.features = JSON.parse(JSON.stringify(temp));
  //   data.features.push(newPoint);

  //   if (!map) return;

  //   (map.getSource(SourceID.activities) as GeoJSONSource).setData(data);

  //   setPointData(data);
  // }

  useEffect(() => {
    handleOnFilterData();
  }, [siteChosen, filterTime, filterActivities]);

  useEffect(() => {
    if (!map) return;

    function handleZoomInCluster(e: MapMouseEvent) {
      if (!map) return;

      const features = map.queryRenderedFeatures(e.point, {
        layers: ["cluster-point"],
      });

      const clusterId = features[0]?.properties?.cluster_id;

      (
        map.getSource("activities-point") as GeoJSONSource
      ).getClusterExpansionZoom(clusterId, (err, zoom) => {
        if (err) throw new Error(err.message);

        // map.easeTo({
        //   center: features[0].geometry?.coordinates,
        //   zoom,
        // });
      });
    }

    map.on("click", "cluster-point", handleZoomInCluster);

    return () => {
      map.off("click", "cluster-point", handleZoomInCluster);
    };
  }, [siteChosen]);

  return (
    <>
      {pointData && (
        <Source
          id={SourceID.activities}
          type="geojson"
          data={pointData}
          cluster={true}
          clusterMaxZoom={15}
          clusterRadius={50}
        >
          <Layer
            id="cluster-point"
            type="circle"
            paint={{
              "circle-color": [
                "step",
                ["get", "point_count"],
                "#51bbd6",
                80,
                "#f1f075",
                110,
                "#f28cb1",
              ],
              "circle-opacity": 0.7,
              "circle-radius": [
                "step",
                ["get", "point_count"],
                20,
                80,
                28,
                110,
                35,
              ],
              "circle-stroke-color": [
                "step",
                ["get", "point_count"],
                "#51bbd6",
                80,
                "#f1f075",
                110,
                "#f28cb1",
              ],
              "circle-stroke-width": 1,
            }}
            filter={["has", "point_count"]}
          />
          {/* Label cluster count */}
          <Layer
            type="symbol"
            layout={{
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 16,
              "text-anchor": "center",
              "text-allow-overlap": false,
            }}
            paint={{
              "text-color": "#000",
            }}
            filter={["has", "point_count"]}
          />
          {/* Activities Point */}
          <Layer
            id="activities_point"
            type="circle"
            paint={{
              "circle-stroke-color": [
                "match",
                ["get", "activity"],
                ...CaseActivitiesValues,
                // Other Values
                "rgba(255, 196, 54, 0.3)",
              ],
              "circle-stroke-width": 1,
              "circle-radius": 6.5,
              "circle-opacity": 0.8,
              "circle-color": [
                "match",
                ["get", "activity"],
                ...CaseActivitiesValues,
                // Other Values
                "rgba(204, 204, 204, .7)",
              ],
              "circle-pitch-scale": "map",
              "circle-radius-transition": { duration: 0.2 },
            }}
            filter={["all", ["!", ["has", "point_count"]]]}
          />
        </Source>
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

      {/* {viewMode === viewModeCons.edit && (
        <Editor site={site} updatePointFunc={updatePoint} />
      )} */}

      <div
        className="fixed bottom-14"
        style={{
          left: viewMode !== viewModeArr[viewModeCons.edit] ? "unset" : "24px",
          right: viewMode !== viewModeArr[viewModeCons.edit] ? "24px" : "unset",
        }}
      >
        <div
          className="rounded-lg mb-4"
          style={{ backdropFilter: "blur(5px)" }}
        >
          <table className="filter-table time-table rounded-lg w-full bg-white/15 border-separate border-spacing-0">
            <thead>
              <tr>
                <th>Time</th>
                <th>Formal</th>
                <th>Informal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>6 A.M - 6 P.M</td>
                <td
                  className="time_filter"
                  onClick={(e) =>
                    handleFilterTime(e, { time: "1", informal: false })
                  }
                >
                  1
                </td>
                <td
                  className="time_filter"
                  onClick={(e) =>
                    handleFilterTime(e, { time: "1", informal: true })
                  }
                >
                  i1
                </td>
              </tr>
              <tr>
                <td>6 P.M - 10 P.M</td>
                <td
                  className="time_filter"
                  onClick={(e) =>
                    handleFilterTime(e, { time: "2", informal: false })
                  }
                >
                  2
                </td>
                <td
                  className="time_filter"
                  onClick={(e) =>
                    handleFilterTime(e, { time: "2", informal: true })
                  }
                >
                  i2
                </td>
              </tr>
              <tr>
                <td>10 P.M - 6 A.M</td>
                <td
                  className="time_filter"
                  onClick={(e) =>
                    handleFilterTime(e, { time: "3", informal: false })
                  }
                >
                  3
                </td>
                <td
                  className="time_filter"
                  onClick={(e) =>
                    handleFilterTime(e, { time: "3", informal: true })
                  }
                >
                  i3
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <AnnotationTable
          items={CaseActivitiesValues}
          filter={filterActivities}
          setFilter={setFilterActivities}
        />
      </div>
    </>
  );
};

export default Activities;
