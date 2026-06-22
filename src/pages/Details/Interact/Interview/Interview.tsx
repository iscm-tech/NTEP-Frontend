import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Layer, Source, useMap } from "react-map-gl";
import { useToast } from "../../../../hooks/use-toast";

// Assets
import "react-photo-view/dist/react-photo-view.css";
import "./style.css";
import locate from "../../../../assets/images/locate.png";
import chartdata from "../../../../assets/data/chartdata";
import {
  ChartColumnBigIcon,
  ChartPieIcon,
  ChevronsUpDownIcon,
  CirclePlusIcon,
  MessageCircleWarningIcon,
} from "lucide-react";

// Data
import { SourceID, viewModeArr, viewModeCons } from "../../../../constants";
import { SiteChosenContext } from "../../../SiteSelection/SiteSelection";
import { EditModeData, ViewModeContext } from "../../Details";

// Services

import EditSideBar from "../../../../components/EditSideBar/EditSideBar";
import ChartCustom from "../../../../components/ChartCustom/ChartCustom";
import PhotoSlide from "../../../../components/PhotoSlide/PhotoSlide";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../../../components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../../../components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../../components/ui/dropdown-menu";
import { Input } from "../../../../components/ui/input";
import { Separator } from "../../../../components/ui/separator";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../../components/ui/alert";

import AccordionCustom from "../../../../components/AccordionCustom/AccordionCustom";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import interviewServices from "@/services/data/layers/interview.services";
import { AxiosError } from "axios";

const chartConfig = {
  pie: "pie",
  bar: "bar",
  likert: "likert",
  axis: {
    x: "x",
    y: "y",
  },
};

const Interview = () => {
  const { toast } = useToast();

  const { siteChosen } = useContext(SiteChosenContext);
  const { viewMode } = useContext(ViewModeContext);
  const { scenarioChosen } = useContext(EditModeData);

  const { map } = useMap();

  const [imageGallery, setImageGallery] = useState(null);
  const [show, setShow] = useState(false);
  const [chartData, setChartData] = useState(null);

  const savedHandleInterviewClickFunction = useRef();

  const interviewData = useQuery({
    queryKey: ["interviewData", scenarioChosen?.id ?? ""],
    queryFn: async () => {
      if (!scenarioChosen?.id) {
        throw { message: "Invalid Scenario" };
      }

      const { data, message } = (
        await interviewServices.getAllInterviewPoints(scenarioChosen.id)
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

  // useRef to save the last version so we can easily remove the last function
  // const showInterviewGallery = useCallback(
  //   async (e) => {
  //     setShow(true);
  //     const siteID = siteChosen.properties.id;
  //     let id = e.features[0].properties.id;
  //     let galleryRef = getRef(
  //       `/${params.area}/media/${siteID}/interview/${id}`,
  //     );
  //     let imgsRef = await listChilds(galleryRef);
  //     let gallery = [];
  //     for (let ref of imgsRef) {
  //       let url = await getDownloadUrl(ref);
  //       gallery.push(url);
  //     }
  //     setImageGallery(gallery);
  //   },
  //   [siteChosen],
  // );

  // useEffect(() => {
  //   // Use to remove the last function (on the previous render which had old value)
  //   if (savedHandleInterviewClickFunction.current)
  //     map.off(
  //       "click",
  //       "interview_point",
  //       savedHandleInterviewClickFunction.current,
  //     );

  //   savedHandleInterviewClickFunction.current = showInterviewGallery;
  //   map.on("click", "interview_point", showInterviewGallery);
  // }, [siteChosen]);

  // useEffect(() => {
  //   async function loadChart() {
  //     console.log(siteChosen, params.area);
  //     let ref = getRef(
  //       `${params.area}/charts_data/${siteChosen.properties.id}/${scenarioChosen.name}/chart.json`,
  //     );
  //     const url = await getDownloadUrl(ref);
  //     const res = await fetch(url);
  //     const data = await res.json();

  //     setChartData(data);
  //   }

  //   if (typeof scenarioChosen !== "string") {
  //     loadChart();
  //   } else {
  //     setChartData(chartdata);
  //   }
  // }, [scenarioChosen]);

  // Loading image icon for location and set event listeners for click point
  useEffect(() => {
    if (!map) return;

    map.loadImage(locate, (err, image) => {
      if (err) throw err;

      if (!map.hasImage("locate") && image) {
        map.addImage("locate", image);
      }
    });

    map.on("mouseover", "interview_point", () => {
      map.getCanvas().style.cursor = "pointer";
    });

    map.on("mouseleave", "interview_point", () => {
      map.getCanvas().style.cursor = "grab";
    });
  }, [map]);

  return (
    <>
      {interviewData.data && (
        <Source
          type="geojson"
          data={interviewData.data}
          id={SourceID.interview}
        >
          <Layer
            id="interview_point"
            type="symbol"
            layout={{
              "icon-image": "locate",
              "icon-size": 0.06,
            }}
            paint={{
              "icon-color": "black",
            }}
          />
        </Source>
      )}

      {/* {show && (
        <PhotoSlide
          gallery={imageGallery}
          onCloseHandler={() => {
            setImageGallery(null);
            setShow(false);
          }}
          isLoading={show}
          setIsLoading={setShow}
        />
      )} */}

      {!imageGallery && show && <loading />}

      {/* {viewMode !== viewModeArr[viewModeCons.edit] && chartData && (
        <div className="w-[500px] h-[350px] fixed bottom-5 left-8">
          <Tabs defaultValue="chart1" className="w-full">
            <TabsList className="w-fit">
              {Array(chartData.length)
                .fill(0)
                .map((_, index) => (
                  <TabsTrigger
                    value={`chart${index + 1}`}
                    className="w-fit"
                    key={index}
                  >
                    {index + 1}
                  </TabsTrigger>
                ))}
            </TabsList>
            {chartData.map((chart, index) => (
              <TabsContent
                className="w-[400px] h-[300px]"
                value={`chart${index + 1}`}
                key={index}
              >
                <ChartCustom
                  chartData={
                    chart.typeChart === chartConfig.likert
                      ? { ...chart, typeChart: "bar" }
                      : chart
                  }
                  width={450}
                  height={300}
                />
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )} */}

      {/* {viewMode === viewModeCons.edit && <Editor site={site} />} */}
    </>
  );
};

export default Interview;
