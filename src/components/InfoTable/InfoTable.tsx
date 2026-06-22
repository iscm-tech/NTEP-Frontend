import "./InfoTable.css";

const InfoTable = ({
  infoList,
  name,
  cx,
  cy,
  maxWidth,
  maxHeight,
}: {
  infoList: { title: string; content: string }[];
  name?: string;
  cx: { position: string; value: string };
  cy: { position: string; value: string };
  maxWidth?: string;
  maxHeight?: string;
}) => {
  return (
    <div
      className="info-table__container"
      style={{ [cx.position]: cx.value, [cy.position]: cy.value }}
    >
      {/* <header>{name}</header> */}
      <section className="info-table__body">
        {infoList.map((info) => (
          <div className="info-table__row" key={info.title}>
            <span>{info.title}</span>
            <span>{info.content}</span>
          </div>
        ))}
      </section>
    </div>
  );
};

export default InfoTable;
