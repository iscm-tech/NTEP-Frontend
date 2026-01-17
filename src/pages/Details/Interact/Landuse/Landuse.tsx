import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Layer, Source, useMap } from "react-map-gl";
import * as turf from "@turf/turf";
import { toast, useToast } from "../../../../hooks/use-toast";
import "mapbox-gl";
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import $ from "jquery";
import firebaseAuth from "../../../../services/firebase/firebaseAuth";
import path from "path";

// Assets
import settings from "../../../../assets/images/settings.json";
import reload from "../../../../assets/images/reload.json";
import "./style.css";

// Data
import {
  SiteChosenContext,
  SiteDataContext,
} from "../../../SiteSelection/SiteSelection";
import {
  CaseLanduseValues,
  SourceID,
  viewModeCons,
} from "../../../../constants/index";
import { EditModeData, ViewModeContext } from "../../Details";

// Services
// import {
//   getDownloadUrl,
//   getMeta,
//   getRef,
//   listChilds,
//   updloadFile,
//   updloadScenario,
// } from "../../../../services/firebaseStorage";
import { uploadString } from "firebase/storage";

// Components
import InfoTable from "../../../../components/InfoTable/InfoTable";
import AnnotationTable from "../../../../components/AnnotationTable/AnnotationTable";
import EditSideBar from "../../../../components/EditSideBar/EditSideBar";
import AccordionCustom from "../../../../components/AccordionCustom/AccordionCustom";
import RadioGroups from "../../../../components/RadioGroups/RadioGroups";
import ChartCustom from "../../../../components/ChartCustom/ChartCustom";
import { ImageList, ImageListItem } from "@mui/material";
import LottieIcon from "../../../../components/LottieIcon/LottieIcon";
import SpeedDialCustom from "../../../../components/SpeedDialCustom/SpeedDialCustom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogTitle,
} from "../../../../components/ui/dialog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "../../../../components/ui/carousel";
import { Image } from "antd";
import { Textarea } from "../../../../components/ui/textarea";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../../components/ui/alert";
import { Skeleton } from "antd";
import { MessageCircleWarningIcon } from "lucide-react";



const Landuse = ({ site }) => {
  const { landuseData } = useContext(SiteDataContext);
  const { viewMode } = useContext(ViewModeContext);
  const { scenarioChosen } = useContext(EditModeData);
  const { siteChosen } = useContext(SiteChosenContext);

  const tableMaxWidth = 300,
    tableMaxHeight = 350;

  const mouseDivRef = useRef();
  const { map } = useMap();

  const [infoTablePosition, setInfoTablePosition] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const [infoTable, setInfoTable] = useState([]);
  const [landuseStatistic, setLanduseStatistic] = useState(null);

  const [filterLand, setFilterLand] = useState(null);
  const [polygonChosen, setPolygonChosen] = useState(null);

  const [gallery, setGallery] = useState(null);
  const [showGallery, setShowGallery] = useState(false);

  useEffect(() => {
    // Handling show info tag when hover on layer (land polygon)
    function controlInfoTable(e) {
      setShowTable(true);

      // let hoveredPolygonId = e.features[0].id;

      let polygon =
        e.features[0].geometry.type === "Polygon"
          ? turf.polygon(e.features[0].geometry.coordinates)
          : turf.multiPolygon(e.features[0].geometry.coordinates);

      setInfoTable([
        { title: "Landuse", content: e.features[0].properties.Landuse },
        {
          title: "Area",
          content: <div>{turf.round(turf.area(polygon), 5)} m&sup2;</div>,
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
    const dataChart = {
      typeChart: "pie",
      title: "Proportaion of landuse functions",
      labels: {},
      dataset: [{ backgroundColor: [], data: [] }],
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

    const temp = [],
      labels_index = [];
    CaseLanduseValues.forEach((item, id) => {
      if (id % 2 === 0) {
        dataChart.labels = { ...dataChart.labels, [item]: labels_index.length };
        temp[labels_index.length] = 0;
        labels_index.push(item);
      } else {
        dataChart.dataset[0].backgroundColor.push(item);
      }
    });

    if (landuseData[site]) {
      landuseData[site].features.forEach((feature) => {
        if (
          feature.properties.Landuse &&
          temp[dataChart.labels[feature.properties.Landuse]] >= 0
        )
          temp[dataChart.labels[feature.properties.Landuse]]++;
      });

      dataChart.dataset[0].data = temp;
      dataChart.labels = Object.keys(dataChart.labels);

      setLanduseStatistic(dataChart);
    }
  }, [site, landuseData[site]]);

  async function getDesignImagesGallery(landuse_id) {
    setShowGallery(true);
    let ref = getRef(
      `nha_trang/media/${siteChosen.properties.id}/design_images/${scenarioChosen.name}/landuse/${landuse_id}`
    );

    const items = await listChilds(ref);
    const gallery = [];
    for (let item of items) {
      const url = await getDownloadUrl(item);
      const meta = await getMeta(item);
      if (meta.contentType.includes("image"))
        gallery.push({ name: item.name, url });
      else {
        const res = await fetch(url);
        const data = await res.text();
        const basename = path.basename(item.name, ".json");

        for (const img of gallery)
          if (img.name == basename) {
            img.text = data;
            break;
          }
      }
    }
    if (gallery.length > 0) {
      setGallery(gallery);
    } else {
      setShowGallery(false);
      toast({ title: "This area hasn't had any images yet" });
    }
  }

  useEffect(() => {
    async function handleShowGallery(e) {
      await getDesignImagesGallery(e.features[0].id);
    }

    if (viewMode !== viewModeCons.edit) {
      map.on("dblclick", "landuse_selection", handleShowGallery);
    } else {
      map.off("dblclick", "landuse_selection", handleShowGallery);
    }

    return () => {
      map.off("dblclick", "landuse_selection", handleShowGallery);
    };
  }, [site, viewMode, scenarioChosen]);

  return (
    <>
      {site && (
        <Source
          type="geojson"
          data={landuseData[site]}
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
                ["get", "Landuse"],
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
                ? ["==", ["get", "Landuse"], filterLand]
                : ["!=", ["get", "Landuse"], null]
            }
          />
        </Source>
      )}

      {landuseStatistic && viewMode !== viewModeCons.edit && (
        <div className="fixed bottom-0 left-8">
          <ChartCustom chartData={landuseStatistic} />
        </div>
      )}

      {/* Draw Border For Chosen Polygon */}
      {polygonChosen && viewMode === viewModeCons.edit && (
        <Source type="geojson" data={polygonChosen}>
          <Layer
            type="fill"
            paint={{
              "fill-color": "black",
              "fill-opacity": 0.3,
            }}
            // filter the polygon based on Landuse value
            filter={
              filterLand
                ? ["==", ["get", "Landuse"], filterLand]
                : ["!=", ["get", "Landuse"], null]
            }
          />
        </Source>
      )}

      <div className="fixed" ref={mouseDivRef}>
        {showTable && (
          <InfoTable
            infoList={infoTable}
            cx={infoTablePosition.px}
            cy={infoTablePosition.py}
            maxWidth={tableMaxWidth}
            maxHeight={tableMaxHeight}
          />
        )}
      </div>

      <div
        className="fixed bottom-14"
        style={{
          left: viewMode !== viewModeCons.edit ? "unset" : "24px",
          right: viewMode !== viewModeCons.edit ? "24px" : "unset",
        }}
      >
        <AnnotationTable
          items={CaseLanduseValues}
          filter={filterLand}
          setFilter={setFilterLand}
        />
      </div>

      {viewMode === viewModeCons.edit && (
        <Editor
          site={site}
          handleChangeChosenLanduse={setPolygonChosen}
          chartData={landuseStatistic}
        />
      )}

      {/* {showGallery && (
        <PhotoSlide
          gallery={gallery}
          onCloseHandler={() => {
            setGallery(null);
            setShowGallery(false);
          }}
          isLoading={showGallery}
          setIsLoading={setShowGallery}
        />
      )} */}

      <Dialog open={showGallery} onOpenChange={setShowGallery}>
        <DialogOverlay className="z-[999]" />
        <DialogContent className="w-[90vw] h-[80vh] !max-w-none z-[9999]">
          <DialogTitle className="h-fit"></DialogTitle>
          <DialogDescription></DialogDescription>
          <Carousel className="w-[87vw] h-[70vh]">
            <CarouselContent className="h-full">
              {gallery &&
                gallery.map((item) => (
                  <CarouselItem key={item.name}>
                    <div className="p-1 w-[87vw] h-[70vh]">
                      <div
                        className="h-[70vh] w-[87vw] flex gap-8"
                        key={item.name}
                      >
                        <figure className="flex-1 h-full">
                          <Image
                            width="100%"
                            height="100%"
                            preview={false}
                            src={item.url}
                            maskClassName="z-[999999]"
                            rootClassName="z-[999999]"
                          />
                        </figure>
                        {item.text && (
                          <span className="text-black flex-1">{item.text}</span>
                        )}
                      </div>
                    </div>
                  </CarouselItem>
                ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Landuse;
