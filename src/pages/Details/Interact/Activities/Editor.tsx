import React from "react";

export default function Editor({ site, updatePointFunc }) {
  const { siteChosen } = useContext(SiteChosenContext);
  const { activitiesData, landuseData, buildinguseData, interviewPointData } =
    useContext(SiteDataContext);
  const { scenarioChosen } = useContext(EditModeData);

  const [imagesUpload, setImagesUpload] = useState([]);
  const [pointTick, setPointTick] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const { map } = useMap();
  const { toast } = useToast();

  // Add new point
  useEffect(() => {
    function handleClickOnEmpty(e) {
      setPointTick((prev) => ({
        ...prev,
        id: "test",
        coordinates: {
          lng: e.lngLat.lng.toFixed(7),
          lat: e.lngLat.lat.toFixed(7),
        },
      }));
    }

    function handleClickOnExistedPoint(e) {
      let point = activitiesData[site].features.filter(
        (point) => point.properties.id === e.features[0].properties.id,
      )[0];

      setPointTick({
        id: e.features[0].properties.id,
        coordinates: {
          lng: point.geometry.coordinates[0],
          lat: point.geometry.coordinates[1],
        },
        item_1: e.features[0].properties.item_1,
        timeChosen: {
          time: e.features[0].properties["Time"],
          informal: e.features[0].properties["Informal"].toString(),
        },
      });
    }
    map.on("dblclick", `fill_${siteChosen.properties.id}`, handleClickOnEmpty);

    map.on("dblclick", "activities_point", handleClickOnExistedPoint);

    if (pointTick.coordinates) {
      updatePointFunc({
        type: "Feature",
        properties: {
          id: pointTick.id,
          Time: pointTick.timeChosen && pointTick.timeChosen.time,
          Informal: pointTick.timeChosen && pointTick.timeChosen.informal,
          Item: pointTick?.item_1,
          item_1: pointTick?.item_1,
        },
        geometry: {
          type: "Point",
          coordinates: [pointTick.coordinates.lng, pointTick.coordinates.lat],
        },
      });
    }

    return () => {
      map.off("dblclick", "activities_point", handleClickOnExistedPoint);
      map.off(
        "dblclick",
        `fill_${siteChosen.properties.id}`,
        handleClickOnEmpty,
      );
    };
  }, [pointTick]);

  // Handle Tick Time Table
  function handleChooseTime(e, time) {
    if (!$(e.target).hasClass("active")) {
      if (pointTick?.timeChosen?.informal !== time.informal) {
        $(".edit-bar__container td.active").removeClass("active");
        $(e.target).addClass("active");
        setPointTick((prev) => ({
          ...prev,
          timeChosen: { time: time.time, informal: time.informal },
        }));
      } else {
        $(e.target).addClass("active");
        let t = (pointTick.timeChosen.time + time.time).split("");
        t = t.sort().join("");
        setPointTick((prev) => ({
          ...prev,
          timeChosen: { time: t, informal: time.informal },
        }));
      }
    } else {
      $(e.target).removeClass("active");
      let t = pointTick.timeChosen?.time.replace(time.time, "");
      setPointTick((prev) => ({
        ...prev,
        timeChosen: { time: t, informal: time.informal },
      }));
    }
  }

  // Handle Upload Images
  // function handleUploadImages({ target: { files } }) {
  //   console.log(files);
  //   if (files) {
  //     let imgs = [];
  //     for (var i = 0; i < files.length; i++) {
  //       imgs.push(URL.createObjectURL(files[i]));
  //     }
  //     setImagesUpload(imgs);
  //   }
  // }

  // Handle Upload Scenario (Update/Add New)
  async function submitScenario(e) {
    e.preventDefault();
    // console.log(pointTick);

    setIsLoading(true);

    const formData = new FormData(e.target);
    let params = {};

    for (let [fieldName, val] of formData.entries()) params[fieldName] = val;
    params.Time = pointTick?.timeChosen?.time;
    params.Informal = pointTick?.timeChosen?.informal;
    delete params.lng;
    delete params.lat;

    let geojson = {
      activities: activitiesData,
      buildinguse: buildinguseData,
      interview: interviewPointData,
      landuse: landuseData,
    };

    // Check if id'point has already been created, overwrite it; otherwise create a new one
    if (pointTick.id !== "test") {
      // overwrite the existing point
      let activities = geojson.activities[site].features.map((activity) => {
        if (activity.properties.id === pointTick.id) {
          activity.properties.Time = pointTick.timeChosen.time;
          activity.properties.Informal = pointTick.timeChosen.informal;
          activity.properties.item_1 = pointTick.item_1;
        }
        return activity;
      });
      geojson.activities[site].features = activities;
    } else {
      // Create new point
      let point = {
        type: "Feature",
        properties: {
          id: uuid(),
          Time: pointTick.timeChosen.time,
          Informal: pointTick.timeChosen.informal,
          Item: pointTick.item_1,
          item_1: pointTick.item_1,
        },
        geometry: {
          type: "Point",
          coordinates: [pointTick.coordinates.lng, pointTick.coordinates.lat],
        },
      };
      geojson.activities[site].features.push(point);
    }

    let scenario =
      typeof scenarioChosen !== "string"
        ? scenarioChosen.name
        : firebaseAuth.auth.currentUser.email +
          "-" +
          params["scenario-name"].trim();

    for (let fileName in geojson) {
      let ref = `/nha_trang/scenarios/${siteChosen.properties.id}/${scenario}/${fileName}.json`;
      await updloadScenario(ref, geojson[fileName]).then(() => {
        // console.log(`Upload ${fileName} successfully`);
      });
    }
    toast({ title: "Upload Successfully!" });
    setIsLoading(false);
  }

  function hanldeUploadImages({ target: { files } }) {
    if (files) {
      let imgs = [];
      for (var i = 0; i < files.length; i++) {
        imgs.push(URL.createObjectURL(files[i]));
      }
      setImagesUpload(imgs);
    }
  }

  return (
    <EditSideBar site={site} submitForm={submitScenario}>
      <AccordionCustom summary="Generals" detailStyles={{ gap: 20 }}>
        <div className="flex items-center jusitfy-between gap-5 mt-2">
          <span className="text-xl text-white">Coordinates</span>
          <span className="flex gap-4">
            <TextFieldCustom
              fieldName="lng"
              label="Lng"
              variant="outlined"
              type="number"
              value={
                pointTick && pointTick.coordinates?.lng
                  ? pointTick && pointTick.coordinates.lng
                  : ""
              }
              helperText={"Longtitude must be between -180 and 180"}
              triggers={(e) => {
                if (Math.abs(e.target.value) > 180) throw new Error();
                // setCoordinates((prev) => ({ ...prev, lng: e.target.value }));
              }}
            />
            <TextFieldCustom
              fieldName="lat"
              label="Lat"
              variant="outlined"
              type="number"
              value={
                pointTick && pointTick.coordinates?.lat
                  ? pointTick.coordinates.lat
                  : ""
              }
              helperText={"Lattitude must be between -90 and 90"}
              triggers={(e) => {
                if (Math.abs(e.target.value) > 90) throw new Error();
                // setCoordinates((prev) => ({ ...prev, lng: e.target.value }));
              }}
            />
          </span>
        </div>
        <AccordionCustom summary="Image Upload">
          {/* Image Components */}
          <div>
            <div className="flex gap-8 items-center mb-3">
              <label className="text-white text-xl">Images</label>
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
                        action: () => setImagesUpload([]),
                      },
                    ]}
                  />
                </span>
              )}
            </div>
            <div className="max-h-[400px] overflow-auto">
              {imagesUpload.length > 0 && (
                <ImageList cols={Math.min(imagesUpload.length, 3)} gap={8}>
                  {imagesUpload.map((image) => (
                    <ImageListItem key={image}>
                      <img src={`${image}`} loading="lazy" />
                    </ImageListItem>
                  ))}
                </ImageList>
              )}
            </div>
            {!(imagesUpload.length > 0) && (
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
              onChange={hanldeUploadImages}
            />
          </div>
        </AccordionCustom>
        <AccordionCustom summary="Function">
          <RadioGroups
            items={CaseActivitiesValues}
            nameGroup="activities"
            defaultValue={pointTick && pointTick?.item_1}
            setValue={(e) => {
              setPointTick((prev) => ({
                ...prev,
                item_1: e.target.value,
              }));
            }}
          />
        </AccordionCustom>

        <table className="time-table rounded-lg w-full bg-white/15 border-separate border-spacing-0">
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
                className={`time_filter ${
                  pointTick &&
                  String(pointTick?.timeChosen?.time).includes("1") &&
                  pointTick?.timeChosen?.informal === "0" &&
                  "active"
                }`}
                onClick={(e) =>
                  handleChooseTime(e, { time: "1", informal: "0" })
                }
              >
                1
              </td>
              <td
                className={`time_filter ${
                  pointTick &&
                  String(pointTick?.timeChosen?.time).includes("1") &&
                  pointTick?.timeChosen?.informal === "1" &&
                  "active"
                }`}
                onClick={(e) =>
                  handleChooseTime(e, { time: "1", informal: "1" })
                }
              >
                i1
              </td>
            </tr>
            <tr>
              <td>6 P.M - 10 P.M</td>
              <td
                className={`time_filter ${
                  pointTick &&
                  String(pointTick?.timeChosen?.time).includes("2") &&
                  pointTick?.timeChosen?.informal === "0" &&
                  "active"
                }`}
                onClick={(e) =>
                  handleChooseTime(e, { time: "2", informal: "0" })
                }
              >
                2
              </td>
              <td
                className={`time_filter ${
                  pointTick &&
                  String(pointTick?.timeChosen?.time).includes("2") &&
                  pointTick?.timeChosen?.informal === "1" &&
                  "active"
                }`}
                onClick={(e) =>
                  handleChooseTime(e, { time: "2", informal: "1" })
                }
              >
                i2
              </td>
            </tr>
            <tr>
              <td>10 P.M - 6 A.M</td>
              <td
                className={`time_filter ${
                  pointTick &&
                  String(pointTick?.timeChosen?.time).includes("3") &&
                  pointTick?.timeChosen?.informal === "0" &&
                  "active"
                }`}
                onClick={(e) =>
                  handleChooseTime(e, { time: "3", informal: "0" })
                }
              >
                3
              </td>
              <td
                className={`time_filter ${
                  pointTick &&
                  String(pointTick?.timeChosen?.time).includes("3") &&
                  pointTick?.timeChosen?.informal === "1" &&
                  "active"
                }`}
                onClick={(e) =>
                  handleChooseTime(e, { time: "3", informal: "1" })
                }
              >
                i3
              </td>
            </tr>
          </tbody>
        </table>
      </AccordionCustom>
      <button
        type="submit"
        className="text-white text-lg mt-4 w-full p-[6px] bg-black rounded-md border border-[#ccc] font-bold"
      >
        Save
      </button>
      {isLoading && <loading />}
    </EditSideBar>
  );
}
