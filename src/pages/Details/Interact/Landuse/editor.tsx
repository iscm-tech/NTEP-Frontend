import { SiteChosenContext } from "@/pages/SiteSelection/SiteSelection";
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import EditSideBar from "../../../../components/EditSideBar/EditSideBar";
import AccordionCustom from "../../../../components/AccordionCustom/AccordionCustom";
import RadioGroups from "../../../../components/RadioGroups/RadioGroups";
import { ImageList, ImageListItem } from "@mui/material";
import LottieIcon from "../../../../components/LottieIcon/LottieIcon";
import SpeedDialCustom from "../../../../components/SpeedDialCustom/SpeedDialCustom";
import $ from "jquery";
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
import settings from "../../../../assets/images/settings.json";
import reload from "../../../../assets/images/reload.json";
import { EditModeData } from "../../Details";
import { Layer, Source, useMap } from "react-map-gl";
import { useToast } from "@/hooks/use-toast";
import { GeoJSONSource, MapMouseEvent } from "mapbox-gl";
import {
  LanduseSchema,
  LandusesFeatureCollectionType,
  LanduseType,
} from "@/schemas/layers/landuses.schema";
import { useQueryClient } from "@tanstack/react-query";
import {
  CaseLanduseValues,
  SourceID,
  viewModeArr,
  viewModeCons,
} from "@/constants";

const draw = new MapboxDraw({
  controls: {
    polygon: true,
    trash: true,
    combine_features: false,
    uncombine_features: false,
    line_string: false,
    point: false,
  },
  touchEnabled: false,
});

const Editor = () => {
  const { siteChosen } = useContext(SiteChosenContext);
  const { scenarioChosen } = useContext(EditModeData);

  const queryClient = useQueryClient();

  const [isLoading, setIsLoading] = useState(false);
  const [active, setActive] = useState(false);
  const [polygonChosen, setPolygonChosen] = useState<LanduseType | null>(null);

  const { map } = useMap();
  const { toast } = useToast();

  const landuseData = queryClient.getQueryData<LandusesFeatureCollectionType>([
    "landuseData",
    scenarioChosen?.id ?? "",
  ]);

  async function submitScenario(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    let params: { [key: string]: any } = {};

    for (let [fieldName, val] of formData.entries()) params[fieldName] = val;

    // Upload GeoJSON Data

    // let scenario =
    //   typeof scenarioChosen !== "string"
    //     ? scenarioChosen.name
    //     : firebaseAuth.auth.currentUser.email +
    //       "-" +
    //       params["scenario-name"].trim();

    // for (let fileName in geojson) {
    //   let ref = `/nha_trang/scenarios/${siteChosen.properties.id}/${scenario}/${fileName}.json`;
    //   await updloadScenario(ref, geojson[fileName]).then(() => {
    //     // console.log(`Upload ${fileName} successfully`);
    //   });
    // }

    toast({ title: "Upload Successfully!" });
    setIsLoading(false);
  }

  function handleUploadImages({
    target: { files },
  }: {
    target: { files: File[] };
  }) {
    if (files) {
      let imgs = [];
      for (var i = 0; i < files.length; i++) {
        imgs.push({
          name: files[i].name,
          url: URL.createObjectURL(files[i]),
          file: files[i],
        });
      }

      // setImagesUpload((prev) => {
      //   let temp;
      //   const filterMedia = prev.filter((media) => {
      //     if (media.id == polygonChosen.id) temp = media;
      //     return media.id != polygonChosen.id;
      //   });

      //   if (filterMedia.length == prev.length) {
      //     return [...prev, { id: polygonChosen.id, images: imgs }];
      //   } else {
      //     temp.images = imgs;
      //     return [...filterMedia, temp];
      //   }
      // });
    }
  }

  // function handleResetImage() {
  //   setImagesUpload((prev) => {
  //     return prev.filter((media) => media.id != polygonChosen.id);
  //   });
  // }

  const handleEditPolygon = useCallback(
    async (e: MapMouseEvent) => {
      if (!map) return;

      const clickedFeature = e.features?.length ? e.features[0] : null;

      const parse = LanduseSchema.safeParse(clickedFeature);

      if (!parse.success) {
        toast({
          title: "Invalid Feature",
          duration: 1500,
        });

        return;
      }

      map.getMap().doubleClickZoom.disable();
      draw.deleteAll();

      if (parse.data.properties.id == polygonChosen?.properties.id) {
        setPolygonChosen(null);
        // setImagesUpload([]);
      } else {
        const feature_id = draw.add(parse.data)[0];
        setPolygonChosen(parse.data);

        if (typeof scenarioChosen === "string") {
          toast({ title: "This area hasn't had any images yet" });
          return;
        }
      }
    },
    [polygonChosen, scenarioChosen],
  );

  const handleTrashPolygon = useCallback(() => {
    if (!map) return;

    let data: LandusesFeatureCollectionType = JSON.parse(
      JSON.stringify(landuseData),
    );
    // editHistories.pushHistory(JSON.parse(JSON.stringify(landuseData[site])));

    data.features = data.features.filter(
      (polygon) => polygon.properties.id != polygonChosen?.properties.id,
    );

    setPolygonChosen(null);

    (map.getSource(SourceID.landuse) as GeoJSONSource).setData(data);
    // landuseData = data;
  }, [polygonChosen, landuseData]);

  const handleUpdatePolygon = useCallback(
    (e: any) => {
      if (!map) return;

      let data: LandusesFeatureCollectionType = JSON.parse(
        JSON.stringify(landuseData),
      );
      let temp: LanduseType | {} = {};
      // editHistories.pushHistory(JSON.parse(JSON.stringify(landuseData[site])));

      data.features = data.features.filter((polygon) => {
        if (polygon.properties.id == polygonChosen?.properties.id)
          temp = polygon;
        return polygon.properties.id != polygonChosen?.properties.id;
      });

      const { data: newPolygon, success } = LanduseSchema.safeParse(temp);

      if (!success) return;

      newPolygon.geometry = e.features[0].geometry;

      data.features.push(newPolygon);

      (map.getSource(SourceID.landuse) as GeoJSONSource).setData(data);
      // landuseData[site] = data;
    },
    [polygonChosen, landuseData],
  );

  // const handleUndoDraw = useCallback(
  //   function () {
  //     // const version = editHistories.undoVer();
  //     // console.log(version, "version");
  //     map.getSource(SourceID.landuse).setData(version);
  //     landuseData[site] = version;
  //     setProjectData((prev) => ({ ...prev, landuse: landuseData }));
  //   },
  //   [landuseData, site],
  // );

  useEffect(() => {
    if (!map) return;

    map.on("dblclick", "landuse_selection", handleEditPolygon);
    map.on("draw.update" as any, handleUpdatePolygon);
    map.on("draw.delete" as any, handleTrashPolygon);

    //  Handle Update Scenario State
    if (polygonChosen?.properties.function && polygonChosen?.properties.id) {
      let data: LandusesFeatureCollectionType = JSON.parse(
        JSON.stringify(landuseData),
      );
      let temp: LanduseType | {} = {};

      data.features = data.features.filter((polygon) => {
        if (polygon.properties.id === polygonChosen.properties.id)
          temp = polygon;
        return polygon.properties.id !== polygonChosen.properties.id;
      });

      const { data: newPolygon, success } = LanduseSchema.safeParse(temp);

      if (!success) return;

      newPolygon.properties.function = polygonChosen.properties.function;

      data.features.push(newPolygon);

      setPolygonChosen(newPolygon);

      (map.getSource(SourceID.landuse) as GeoJSONSource).setData(data);
      // landuseData[site] = data;
    }

    return () => {
      map.off("dblclick", "landuse_selection", handleEditPolygon);
      map.off("draw.update" as any, handleUpdatePolygon);
      map.off("draw.delete" as any, handleTrashPolygon);
      map.getMap().doubleClickZoom.enable();
    };
  }, [polygonChosen?.properties.id, scenarioChosen]);

  useEffect(() => {
    if (!map) return;

    function handleCreateNewPolyon(e: any) {
      if (!map) return;

      const data: LandusesFeatureCollectionType = JSON.parse(
        JSON.stringify(landuseData),
      );

      const { id, ...feature } = e.features[0];

      const newPolygon = {
        ...feature,
        properties: {
          id,
          function: CaseLanduseValues[0],
        },
      };

      data.features.push(newPolygon);

      (map.getSource(SourceID.landuse) as GeoJSONSource).setData(data);
      // landuseData[site] = data;

      setPolygonChosen(newPolygon);
    }

    map.on("draw.create" as any, handleCreateNewPolyon);

    return () => {
      map.off("draw.create" as any, handleCreateNewPolyon);
    };
  }, [siteChosen]);

  useEffect(() => {
    if (!map) return;

    function handleChangeModeChangeCursor() {
      if (!map) return;

      if (draw.getMode() !== draw.modes.SIMPLE_SELECT)
        map.getCanvas().style.cursor = "crosshair";
      else map.getCanvas().style.cursor = "grab";
    }

    map.on("mousemove", handleChangeModeChangeCursor);

    const icon = document.createElement("i");
    icon.classList.add("fa-solid", "fa-rotate-left", "text-black", "text-sm");
    const button = document.createElement("button");
    button.classList.add("mapbox-gl-draw_ctrl-draw-btn", "mapbox-gl-undo");
    button.appendChild(icon);
    // button.onclick = handleUndoDraw;
    button.title = "Undo";

    $(
      ".mapboxgl-control-container .mapboxgl-ctrl-top-right .mapboxgl-ctrl-group.mapboxgl-ctrl",
    ).append([button]);

    return () => {
      map.off("mousemove", handleChangeModeChangeCursor);
    };
  }, []);

  return (
    <>
      <EditSideBar submitForm={submitScenario} drawTool={draw}>
        <AccordionCustom summary="Functions">
          <RadioGroups
            items={CaseLanduseValues}
            nameGroup="landuse"
            defaultValue={polygonChosen && polygonChosen.properties.function}
            setValue={(e: ChangeEvent<HTMLInputElement>) => {
              console.log(e.target.value);
              // setPolygonChosen((prev) => ({
              //   ...prev,
              //   function: e.target.value,
              // }));
            }}
          />
        </AccordionCustom>

        {/* <div className="px-10 h-[500px] flex justify-center">
        {chartData && <ChartCustom chartData={chartData} />}
      </div> */}

        <button
          type="submit"
          className="text-white text-lg mt-4 w-full p-[6px] bg-black rounded-md border border-[#ccc] font-bold"
        >
          Save
        </button>
        {isLoading && <loading />}
      </EditSideBar>

      {polygonChosen && (
        <Source type="geojson" data={polygonChosen}>
          <Layer
            type="fill"
            paint={{
              "fill-color": "black",
              "fill-opacity": 0.3,
            }}
            // filter the polygon based on Landuse value
            // filter={
            //   filterLand
            //     ? ["==", "function", filterLand]
            //     : ["!=", "function", ""]
            // }
          />
        </Source>
      )}
    </>
  );
};

export default Editor;
