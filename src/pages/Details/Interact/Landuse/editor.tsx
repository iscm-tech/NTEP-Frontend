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

const Editor = ({ site, handleChangeChosenLanduse, chartData }) => {
  const { siteChosen } = useContext(SiteChosenContext);
  const {
    activitiesData,
    landuseData,
    buildinguseData,
    interviewPointData,
    setProjectData,
  } = useContext(SiteDataContext);
  const { scenarioChosen } = useContext(EditModeData);

  const [polygonTick, setPolygonTick] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [imagesUpload, setImagesUpload] = useState([]);
  const [active, setActive] = useState(false);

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
    };

    let scenario =
      typeof scenarioChosen !== "string"
        ? scenarioChosen.name
        : firebaseAuth.auth.currentUser.email +
          "-" +
          params["scenario-name"].trim();

    // for (let fileName in geojson) {
    //   let ref = `/nha_trang/scenarios/${siteChosen.properties.id}/${scenario}/${fileName}.json`;
    //   await updloadScenario(ref, geojson[fileName]).then(() => {
    //     // console.log(`Upload ${fileName} successfully`);
    //   });
    // }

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
          if (media.id == polygonTick.id) temp = media;
          return media.id != polygonTick.id;
        });

        if (filterMedia.length == prev.length) {
          return [...prev, { id: polygonTick.id, images: imgs }];
        } else {
          temp.images = imgs;
          return [...filterMedia, temp];
        }
      });
    }
  }

  function handleResetImage() {
    setImagesUpload((prev) => {
      return prev.filter((media) => media.id != polygonTick.id);
    });
  }

  const handleEditPolygon = useCallback(
    async (e) => {
      map.getMap().doubleClickZoom.disable();
      draw.deleteAll();
      console.log(draw.getMode());
      if (e.features[0].properties.id == polygonTick?.id) {
        setPolygonTick({});
        handleChangeChosenLanduse(null);
        setImagesUpload([]);
      } else {
        const feature_id = draw.add(e.features[0])[0];
        setPolygonTick({
          id: feature_id,
          landuse: e.features[0].properties["Landuse"],
        });

        if (typeof scenarioChosen === "string") {
          toast({ title: "This area hasn't had any images yet" });
          return;
        }

        // Loading Uploaded Images
        let ref = getRef(
          `nha_trang/media/${siteChosen.properties.id}/design_images/${scenarioChosen.name}/landuse/${feature_id}`
        );

        const items = await listChilds(ref);
        if (items.length > 0) {
          setActive(true);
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

          setActive(false);
        }
      }
    },
    [polygonTick, scenarioChosen]
  );

  const handleTrashPolygon = useCallback(() => {
    let data = JSON.parse(JSON.stringify(landuseData[site]));
    editHistories.pushHistory(JSON.parse(JSON.stringify(landuseData[site])));

    data.features = data.features.filter(
      (polygon) => polygon.properties.id != polygonTick.id
    );

    handleChangeChosenLanduse(null);

    map.getSource(SourceID.landuse).setData(data);
    landuseData[site] = data;
    setProjectData((prev) => ({ ...prev, landuse: landuseData }));
  }, [polygonTick, landuseData]);

  const handleUpdatePolygon = useCallback(
    (e) => {
      let data = JSON.parse(JSON.stringify(landuseData[site])),
        temp;
      editHistories.pushHistory(JSON.parse(JSON.stringify(landuseData[site])));

      data.features = data.features.filter((polygon) => {
        if (polygon.properties.id == polygonTick.id) temp = polygon;
        return polygon.properties.id != polygonTick.id;
      });

      temp.geometry = e.features[0].geometry;

      data.features.push(temp);

      map.getSource(SourceID.landuse).setData(data);
      landuseData[site] = data;
      // map.getMap().
      setProjectData((prev) => ({ ...prev, landuse: landuseData }));
      console.log(draw.getMode());
    },
    [polygonTick, landuseData]
  );

  const handleUndoDraw = useCallback(
    function () {
      const version = editHistories.undoVer();
      // console.log(version, "version");
      map.getSource(SourceID.landuse).setData(version);
      landuseData[site] = version;
      setProjectData((prev) => ({ ...prev, landuse: landuseData }));
    },
    [landuseData, site]
  );

  try {
    if (draw) console.log(draw.getMode(), "draw mode");
  } catch (error) {
    console.log(error);
  }

  useEffect(() => {
    map.on("dblclick", "landuse_selection", handleEditPolygon);
    map.on("draw.update", handleUpdatePolygon);
    map.on("draw.delete", handleTrashPolygon);

    //  Handle Update Scenario State
    if (polygonTick?.landuse && polygonTick?.id) {
      let data = JSON.parse(JSON.stringify(landuseData[site])),
        temp;

      data.features = data.features.filter((polygon) => {
        if (polygon.properties.id === polygonTick.id) temp = polygon;
        return polygon.properties.id !== polygonTick.id;
      });

      console.log(temp, polygonTick);

      temp.properties.Landuse = polygonTick.landuse;

      data.features.push(temp);

      handleChangeChosenLanduse(temp);

      map.getSource(SourceID.landuse).setData(data);
      landuseData[site] = data;
      setProjectData((prev) => ({ ...prev, landuse: landuseData }));
    }

    return () => {
      map.off("dblclick", "landuse_selection", handleEditPolygon);
      map.off("draw.update", handleUpdatePolygon);
      map.off("draw.delete", handleTrashPolygon);
      map.getMap().doubleClickZoom.enable();
    };
  }, [polygonTick, scenarioChosen]);

  useEffect(() => {
    function handleCreateNewPolyon(e) {
      let data = JSON.parse(JSON.stringify(landuseData[site]));

      const { id, ...feature } = e.features[0];

      data.features.push({
        ...feature,
        properties: {
          id,
          landuse: CaseLanduseValues[0],
        },
      });

      map.getSource(SourceID.landuse).setData(data);
      landuseData[site] = data;
      editHistories.pushHistory(data);
      setProjectData((prev) => ({ ...prev, landuse: landuseData }));
      setPolygonTick({
        id,
      });
    }

    map.on("draw.create", handleCreateNewPolyon);

    return () => {
      map.off("draw.create", handleCreateNewPolyon);
    };
  }, [site]);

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
      ".mapboxgl-control-container .mapboxgl-ctrl-top-right .mapboxgl-ctrl-group.mapboxgl-ctrl"
    ).append([button]);

    return () => {
      map.off("mousemove", handleChangeModeChangeCursor);
    };
  }, []);

  return (
    <EditSideBar site={site} submitForm={submitScenario} drawTool={draw}>
      <AccordionCustom summary="Functions">
        <RadioGroups
          items={CaseLanduseValues}
          nameGroup="landuse"
          defaultValue={polygonTick && polygonTick?.landuse}
          setValue={(e) => {
            setPolygonTick((prev) => ({
              ...prev,
              landuse: e.target.value,
            }));
          }}
        />
      </AccordionCustom>

      {polygonTick?.id && (
        <AccordionCustom summary="Project Images" detailStyles={{ gap: 20 }}>
          <AccordionCustom summary="Image Upload">
            {/* Image Components */}
            <div>
              {imagesUpload.filter((item) => item.id == polygonTick.id).length >
                0 && (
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
                        .filter((item) => item.id == polygonTick.id)[0]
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
                imagesUpload.filter((item) => item.id == polygonTick.id)
                  .length > 0
              ) && (
                <form
                  onClick={() => $(".input-field").click()}
                  className="w-full h-[200px] flex items-center justify-center rounded-lg border-[2px] border-dashed border-[#1475cf] hover:brightness-150 transition-all cursor-pointer"
                >
                  {!active && (
                    <h3 className="flex items-center gap-3 font-bold">
                      Browse Files to upload
                      <i className="fa-solid fa-cloud-arrow-up text-[#1475cf] text-2xl"></i>
                    </h3>
                  )}
                  {active && <Skeleton.Image active={active} />}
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
          {imagesUpload.length > 0 &&
            imagesUpload.filter(
              (img) => img.id == polygonTick.id && img.images.length > 0
            ).length > 0 && (
              <AccordionCustom summary="Text">
                {imagesUpload
                  .filter((img) => img.id == polygonTick.id)[0]
                  ?.images.map((img, index) => (
                    <div key={img.name}>
                      <label className="text-white" htmlFor={img.name}>
                        {`Image ${index + 1}: `}
                      </label>
                      <Textarea
                        className="mt-2 text-black"
                        placeholder={`Type your text for image ${
                          index + 1
                        } here.`}
                        id={img.name}
                        defaultValue={img.text}
                        onBlur={(e) => {
                          const val = e.target.value;
                          if (val) {
                            let temp = null;
                            const imgUpload = imagesUpload.filter((item) => {
                              if (item.id == polygonTick.id) temp = item;

                              return item.id != polygonTick.id;
                            });

                            for (const i of temp.images) {
                              if (i.name == img.name) {
                                i.text = val;
                                break;
                              }
                            }

                            // console.log([...imgUpload, temp]);

                            setImagesUpload(() => [...imgUpload, temp]);
                          }
                        }}
                      />
                    </div>
                  ))}
              </AccordionCustom>
            )}
          <Alert className="border border-[#D14537] bg-transparent">
            <MessageCircleWarningIcon
              className="h-5 w-5 mt-[2px]"
              color="#F88B56"
            />
            <AlertTitle className="text-base text-[#F88B56] ">
              Warning!
            </AlertTitle>
            <AlertDescription className="text-sm italic text-white">
              If you switch to another polygon without save the images and
              texts, the data will be lost!
            </AlertDescription>
          </Alert>
        </AccordionCustom>
      )}

      <div className="px-10 h-[500px] flex justify-center">
        {chartData && <ChartCustom chartData={chartData} />}
      </div>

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

export default Editor;
