import { useToast } from "@/hooks/use-toast";
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import { useContext, useState } from "react";
import { useMap } from "react-map-gl";
import { useParams } from "react-router-dom";

const draw = new MapboxDraw({
  controls: {
    polygon: true,
    trash: true,
    combine_features: true,
    uncombine_features: true,
    line_string: false,
    point: true,
  },
  // modes: MapboxDrawWaypoint.enable(
  //   MapboxDraw.modes,
  //   (feature) => feature.properties.risk
  // ),
});

const Editor = ({ site, handleChangeChosenBuilding, chartData }) => {
  const params = useParams();
  const { siteChosen } = useContext(SiteChosenContext);
  const {
    activitiesData,
    landuseData,
    buildinguseData,
    interviewPointData,
    viewpointsData,
    setProjectData,
  } = useContext(SiteDataContext);
  const { scenarioChosen } = useContext(EditModeData);

  const [polygonTick, setPolygonTick] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [imagesUpload, setImagesUpload] = useState([]);
  const [viewpoint, setViewpoint] = useState(null);

  const { map } = useMap();
  const { toast } = useToast();

  async function submitScenario(e) {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.target);
    let params = {};

    for (let [fieldName, val] of formData.entries()) params[fieldName] = val;

    // Upload GeoJSON Data
    let geojson = {
      activities: activitiesData,
      buildinguse: buildinguseData,
      interview: interviewPointData,
      landuse: landuseData,
      viewpoints: viewpointsData,
    };

    let scenario =
      typeof scenarioChosen !== "string"
        ? scenarioChosen.name
        : firebaseAuth.auth.currentUser.email +
          "-" +
          params["scenario-name"].trim();

    for (let fileName in geojson) {
      let ref = `/${params.area}/scenarios/${siteChosen.properties.id}/${scenario}/${fileName}.json`;
      await updloadScenario(ref, geojson[fileName]).then(() => {
        // console.log(`Upload ${fileName} successfully`);
      });
    }

    // Handle upload media for viewpoints

    for (let media of imagesUpload) {
      let ref = `/${params.area}/media/${siteChosen.properties.id}/viewpoints/${scenario}/${media.id}`;
      for (let img of media.images) {
        await updloadFile(`${ref}/${img.file.name}`, img.file);
        await uploadString(
          getRef(`${ref}/${img.file.name}.json`),
          "faljsdflfkafjsdf",
        );
      }
    }

    toast({ title: "Upload Successfully!" });
    setIsLoading(false);
  }

  function handleUploadImages({ target: { files } }) {
    if (files) {
      let imgs = [];
      for (var i = 0; i < files.length; i++) {
        imgs.push({
          name: files[i].name,
          url: URL.createObjectURL(files[i]),
          file: files[i],
        });
      }

      setImagesUpload((prev) => {
        let temp;
        const filterMedia = prev.filter((media) => {
          if (media.id == viewpoint.properties.id) temp = media;
          return media.id != viewpoint.properties.id;
        });

        if (filterMedia.length == prev.length) {
          return [...prev, { id: viewpoint.properties.id, images: imgs }];
        } else {
          temp.images = imgs;
          return [...filterMedia, temp];
        }
      });
    }
  }

  function handleResetImage() {
    setImagesUpload((prev) => {
      return prev.filter((media) => media.id != viewpoint.properties.id);
    });
  }

  useEffect(() => {
    function handleEditPolygon(e) {
      if (e.features.length == 1) {
        if (e.features[0].properties.id == polygonTick?.id) {
          setPolygonTick({});
          handleChangeChosenBuilding(null);
          draw.delete(e.features[0].id);
        } else {
          setViewpoint(null);
          setPolygonTick({
            id: e.features[0].properties.id,
            buildinguse: e.features[0].properties["Buildsused"],
            height: e.features[0].properties?.height,
          });

          draw.add(e.features[0]);
        }
      }
    }

    function handleUpdate(e) {
      if (polygonTick?.id) {
        let data = JSON.parse(JSON.stringify(buildinguseData[site])),
          temp;
        editHistories.pushHistory(
          JSON.parse(JSON.stringify(buildinguseData[site])),
        );

        data.features = data.features.filter((polygon) => {
          if (polygon.properties.id == polygonTick.id) temp = polygon;
          return polygon.properties.id != polygonTick.id;
        });

        temp.geometry = e.features[0].geometry;

        data.features.push(temp);

        map.getSource(SourceID.buildinguse).setData(data);
        buildinguseData[site] = data;
        setProjectData((prev) => ({ ...prev, buildinguse: buildinguseData }));
      } else if (viewpoint?.id) {
        console.log(viewpoint, draw.getMode());
        let data = JSON.parse(JSON.stringify(viewpointsData[site])),
          temp;
        editHistories.pushHistory(
          JSON.parse(JSON.stringify(viewpointsData[site])),
        );

        data.features = data.features.filter((point) => {
          if (point.properties.id == viewpoint.id) temp = point;
          return point.properties.id != viewpoint.id;
        });

        temp.geometry = e.features[0].geometry;

        data.features.push(temp);

        map.getSource(SourceID.viewpoints).setData(data);
        viewpointsData[site] = data;
        setProjectData((prev) => ({ ...prev, viewpoints: viewpointsData }));
      }
    }

    function handleTrashPolygon() {
      let data = JSON.parse(JSON.stringify(buildinguseData[site]));
      editHistories.pushHistory(
        JSON.parse(JSON.stringify(buildinguseData[site])),
      );

      data.features = data.features.filter(
        (polygon) => polygon.properties.id != polygonTick.id,
      );

      handleChangeChosenBuilding(null);

      map.getSource(SourceID.buildinguse).setData(data);
      buildinguseData[site] = data;
      setProjectData((prev) => ({ ...prev, buildinguse: buildinguseData }));
    }

    function handleControlAddViewPoints() {
      // If users don't choose poylgon, they can't add view points
      if (!polygonTick.id && draw.getMode() === draw.modes.DRAW_POINT) {
        // console.log("first");
        draw.changeMode(draw.modes.SIMPLE_SELECT);
      }
    }

    function handleCreateNew(e) {
      const currentMode = draw.getMode();
      if (currentMode === draw.modes.DRAW_POLYGON) {
        let data = JSON.parse(JSON.stringify(buildinguseData[site]));

        const { id, ...feature } = e.features[0];

        data.features.push({
          ...feature,
          properties: {
            id,
            Buildsused: CaseBuildinguseValues[0],
          },
        });

        map.getSource(SourceID.buildinguse).setData(data);
        buildinguseData[site] = data;
        setProjectData((prev) => ({ ...prev, buildinguse: buildinguseData }));
        setPolygonTick({
          id,
          buildinguse: CaseBuildinguseValues[0],
        });
      } else if (currentMode === draw.modes.DRAW_POINT) {
        let data = JSON.parse(JSON.stringify(viewpointsData[site]));
        const { id, ...viewpoint } = e.features[0];

        data.features.push({
          ...viewpoint,
          properties: {
            id,
            id_build: polygonTick.id,
          },
        });

        map.getSource(SourceID.viewpoints).setData(data);
        viewpointsData[site] = data;
        setProjectData((prev) => ({ ...prev, viewpoints: viewpointsData }));
      }
    }

    async function handleEditViewpoint(e) {
      draw.deleteAll();
      if (e.features[0].properties.id == viewpoint?.properties.id) {
        setViewpoint(null);
      } else {
        const { type, properties, geometry, id } = e.features[0];

        setViewpoint({
          id,
          type,
          properties,
          geometry,
        });

        const feature_id = draw.add(e.features[0]);

        console.log(draw.getMode(), draw.getAll());

        if (typeof scenarioChosen === "string") {
          toast({ title: "This area hasn't had any images yet" });
          return;
        }

        let ref = getRef(
          `/${params.area}/media/${siteChosen.properties.id}/viewpoints/${scenarioChosen.name}/${feature_id}`,
        );

        const items = await listChilds(ref);

        if (items.length > 0) {
          // setActive(true);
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

          setImagesUpload((prev) => {
            let data = JSON.parse(JSON.stringify(prev));
            const arr = data.filter((img) => img.id != feature_id);

            return [...arr, { id: feature_id, images: gallery }];
          });

          // setActive(false);
        }
      }
    }

    map.on("draw.create", handleCreateNew);
    map.on("dblclick", "buildinguse_selection", handleEditPolygon);
    map.on("draw.update", handleUpdate);
    map.on("draw.delete", handleTrashPolygon);
    map.on("draw.modechange", handleControlAddViewPoints);
    map.on("contextmenu", "viewpoints", handleEditViewpoint);

    if (polygonTick?.buildinguse && polygonTick?.id) {
      let data = JSON.parse(JSON.stringify(buildinguseData[site])),
        temp;

      data.features = data.features.filter((polygon) => {
        if (polygon.properties.id === polygonTick.id) temp = polygon;
        return polygon.properties.id !== polygonTick.id;
      });

      temp.properties.Buildsused = polygonTick.buildinguse;
      if (polygonTick.height >= 0) temp.properties.height = polygonTick.height;

      handleChangeChosenBuilding(temp);

      data.features.push(temp);

      map.getSource(SourceID.buildinguse).setData(data);
      buildinguseData[site] = data;
      setProjectData((prev) => ({ ...prev, buildinguse: buildinguseData }));
    } else {
      setViewpoint(null);
    }

    return () => {
      map.off("dblclick", "buildinguse_selection", handleEditPolygon);
      map.off("draw.update", handleUpdate);
      map.off("draw.delete", handleTrashPolygon);
      map.off("draw.modechange", handleControlAddViewPoints);
      map.off("draw.create", handleCreateNew);
      map.off("contextmenu", "viewpoints", handleEditViewpoint);
    };
  }, [polygonTick, viewpoint, scenarioChosen]);

  useEffect(() => {
    function handleChangeModeChangeCursor() {
      if (draw.getMode() !== draw.modes.SIMPLE_SELECT)
        map.getCanvas().style.cursor = "crosshair";
      else map.getCanvas().style.cursor = "grab";
    }

    map.on("mousemove", handleChangeModeChangeCursor);

    return () => {
      map.off("mousemove", handleChangeModeChangeCursor);
    };
  }, []);

  function handleUndoDraw() {
    const version = editHistories.undoVer();
    // console.log(version, "version");
    map.getSource(SourceID.buildinguse).setData(version);
    buildinguseData[site] = version;
    setProjectData((prev) => ({ ...prev, buildinguse: buildinguseData }));
  }

  useEffect(() => {
    function handleChangeModeChangeCursor() {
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
    button.onclick = handleUndoDraw;
    button.title = "Undo";

    $(
      ".mapboxgl-control-container .mapboxgl-ctrl-top-right .mapboxgl-ctrl-group.mapboxgl-ctrl",
    ).append([button]);

    return () => {
      map.off("mousemove", handleChangeModeChangeCursor);
    };
  }, []);

  return (
    <EditSideBar site={site} submitForm={submitScenario} drawTool={draw}>
      <AccordionCustom summary="Attributes">
        <RadioGroups
          items={CaseBuildinguseValues}
          nameGroup="buildinguse"
          defaultValue={polygonTick && polygonTick?.buildinguse}
          setValue={(e) => {
            setPolygonTick((prev) => ({
              ...prev,
              buildinguse: e.target.value,
            }));
          }}
        />
        <div className="flex pl-2 pr-8 gap-8 items-center">
          <label htmlFor="height" className="text-white text-xl">
            Height
          </label>
          <SliderCustom
            min={0}
            max={550}
            defaultValue={polygonTick?.height}
            formatLabel={(value) => `${value} m`}
            name="height"
            updateState={(val) =>
              setPolygonTick((prev) => ({ ...prev, height: Number(val) }))
            }
          />
        </div>
      </AccordionCustom>

      {viewpoint && (
        <AccordionCustom summary="View Point" detailStyles={{ gap: 20 }}>
          <AccordionCustom summary="Image Upload">
            {/* Image Components */}
            <div>
              {imagesUpload.filter((item) => item.id == viewpoint.properties.id)
                .length > 0 && (
                <>
                  <div className="flex gap-8 items-center mb-3">
                    {imagesUpload.length > 0 && (
                      <span className="flex items-center gap-3">
                        <SpeedDialCustom
                          direction="right"
                          icon={
                            <LottieIcon
                              iconType={settings}
                              size={24}
                              color="white"
                              isAnimateOnHover={true}
                            />
                          }
                          actions={[
                            {
                              name: "upload new",
                              icon: (
                                <i className="fa-solid fa-arrow-up-from-bracket"></i>
                              ),
                              action: () => $(".input-field").click(),
                            },
                            {
                              name: "clear all",
                              icon: (
                                <LottieIcon
                                  iconType={reload}
                                  size={20}
                                  isAnimateOnHover={true}
                                  color="black"
                                />
                              ),
                              action: () => handleResetImage(),
                            },
                          ]}
                        />
                      </span>
                    )}
                  </div>
                  <div className="max-h-[350px] overflow-auto">
                    <ImageList
                      style={{
                        display: "flex",
                        overflow: "auto",
                        width: "max-content",
                        padding: "6px",
                      }}
                      gap={8}
                    >
                      {imagesUpload
                        .filter((item) => item.id == viewpoint.properties.id)[0]
                        ?.images.map((img) => (
                          <ImageListItem key={img.name}>
                            <img
                              src={`${img.url}`}
                              className="!h-[300px]"
                              loading="lazy"
                            />
                          </ImageListItem>
                        ))}
                    </ImageList>
                  </div>
                </>
              )}

              {!(
                imagesUpload.filter(
                  (item) => item.id == viewpoint.properties.id,
                ).length > 0
              ) && (
                <form
                  onClick={() => $(".input-field").click()}
                  className="w-full h-[200px] flex items-center justify-center rounded-lg border-[2px] border-dashed border-[#1475cf] hover:brightness-150 transition-all cursor-pointer"
                >
                  <h3 className="flex items-center gap-3 font-bold">
                    Browse Files to upload
                    <i className="fa-solid fa-cloud-arrow-up text-[#1475cf] text-2xl"></i>
                  </h3>
                </form>
              )}
              <input
                type="file"
                accept="image/*"
                className="input-field"
                hidden
                multiple
                onChange={handleUploadImages}
              />
            </div>
          </AccordionCustom>
        </AccordionCustom>
      )}

      {chartData && <ChartCustom chartData={chartData} />}
      <button
        type="submit"
        className="text-white text-lg mt-4 w-full p-[6px] bg-black rounded-md border border-[#ccc] font-bold"
      >
        Save
      </button>
      {isLoading && <loading />}
    </EditSideBar>
  );
};
