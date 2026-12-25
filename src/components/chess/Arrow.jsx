/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { createElement } from "react";
import { gerakKuda, titikPanah, titikKePoints } from "../../modul/papan/index.js";
function isKnightMove(from, to) {
  return gerakKuda(from.col - to.col, from.row - to.row);
}
function Arrow(props) {
  const { move, squareSize, white } = props;
  if (!move[1]) {
    const elementPosition = {
      x: squareSize * move[0].col + "px",
      y: squareSize * move[0].row + "px"
    };
    let rounded = "";
    if (move[0].row === 0 && move[0].col === 0) rounded = white ? "rounded-tl-borderRoundness" : "rounded-br-borderRoundness";
    if (move[0].row === 7 && move[0].col === 0) rounded = white ? "rounded-bl-borderRoundness" : "rounded-tr-borderRoundness";
    if (move[0].row === 0 && move[0].col === 7) rounded = white ? "rounded-tr-borderRoundness" : "rounded-bl-borderRoundness";
    if (move[0].row === 7 && move[0].col === 7) rounded = white ? "rounded-br-borderRoundness" : "rounded-tl-borderRoundness";
    const size = squareSize + "px";
    return <div style={{ top: white ? elementPosition.y : "", bottom: !white ? elementPosition.y : "", left: white ? elementPosition.x : "", right: !white ? elementPosition.x : "", width: size, height: size, backgroundColor: props.color, opacity: props.opacity }} className={`absolute opacity-80 z-[10] ${props.class} ${rounded}`} />;
  }
  const [from, to] = move;
  if (isKnightMove(from, to)) {
    const getTransform = () => {
      const longY = Math.abs(from.row - to.row) > Math.abs(from.col - to.col);
      const toDown = white ? from.row < to.row : from.row > to.row;
      const toLeft = white ? from.col < to.col : from.col > to.col;
      let rotation = 0;
      let scaleX = 1;
      let scaleY = 1;
      if (longY) {
        if (toDown) {
          rotation = 270;
          if (toLeft) scaleY = -1;
        } else {
          rotation = 90;
          if (!toLeft) scaleY = -1;
        }
      } else {
        if (toDown) {
          rotation = 180;
          if (!toLeft) scaleX = -1;
        } else {
          if (toLeft) scaleX = -1;
        }
      }
      return `rotate(${rotation}deg) scaleX(${scaleX}) scaleY(${scaleY})`;
    };
    const fromElementPosition2 = {
      x: squareSize * (white ? from.col : 7 - from.col),
      y: squareSize * (white ? from.row : 7 - from.row)
    };
    const toElementPosition2 = {
      x: squareSize * (white ? to.col : 7 - to.col),
      y: squareSize * (white ? to.row : 7 - to.row)
    };
    const distance2 = {
      x: Math.abs(fromElementPosition2.x - toElementPosition2.x),
      y: Math.abs(fromElementPosition2.y - toElementPosition2.y)
    };
    const longLineLength = Math.abs(Math.max(distance2.x, distance2.y));
    const shortLineLength = Math.abs(Math.min(distance2.x, distance2.y));
    const lineWidth2 = squareSize / 2 * (3 / 7);
    const arrowHeadHeight2 = lineWidth2 * 1.6;
    const arrowHeadWidth = squareSize / 2;
    const height2 = shortLineLength + lineWidth2 / 2;
    const width2 = longLineLength + squareSize / 4 - arrowHeadHeight2;
    const longLineCenter = height2 - lineWidth2 / 2;
    const shortLineCenter = arrowHeadWidth / 2;
    const positionX2 = `${toElementPosition2.x + squareSize / 2 - arrowHeadWidth / 2}px`;
    const positionY2 = `${toElementPosition2.y + squareSize / 2}px`;
    return <svg style={{ top: positionY2, left: positionX2, transformOrigin: `${arrowHeadWidth / 2}px 0`, transform: getTransform(), fill: props.color, stroke: props.color, opacity: props.opacity }} className={`absolute opacity-65 z-[70] pointer-events-none ${props.class}`} width={width2} height={height2} xmlns="http://www.w3.org/2000/svg">
                <polygon strokeWidth={0} points={`0,${arrowHeadHeight2} ${shortLineCenter},0 ${arrowHeadWidth},${arrowHeadHeight2}`} />
                <path fill="none" strokeWidth={lineWidth2} d={`M ${shortLineCenter} ${arrowHeadHeight2 - 1} L ${shortLineCenter} ${longLineCenter} L ${width2} ${longLineCenter}`} />
            </svg>;
  }
  const fromElementPosition = {
    x: squareSize * from.col,
    y: squareSize * from.row
  };
  const toElementPosition = {
    x: squareSize * to.col,
    y: squareSize * to.row
  };
  const distance = {
    x: (fromElementPosition.x - toElementPosition.x) * (white ? 1 : -1),
    y: (fromElementPosition.y - toElementPosition.y) * (white ? 1 : -1)
  };
  const realDistance = Math.sqrt(distance.x ** 2 + distance.y ** 2);
  const angle = Math.atan2(distance.x, distance.y);
  const degs = angle * (180 / Math.PI);
  const width = squareSize / 2;
  const lineCenter = width / 2;
  const lineWidth = width * (3 / 7);
  const arrowHeadHeight = lineWidth * 1.6;
  const height = realDistance - arrowHeadHeight;
  const positionX = `${toElementPosition.x + squareSize / 2 - width / 2}px`;
  const positionY = `${toElementPosition.y + squareSize / 2 - (white ? 0 : height)}px`;
  return <svg style={{ top: white ? positionY : "", bottom: !white ? positionY : "", left: white ? positionX : "", right: !white ? positionX : "", transformOrigin: "50% 0", rotate: -degs + "deg", fill: props.color, stroke: props.color, opacity: props.opacity }} className={`absolute opacity-65 z-[70] pointer-events-none ${props.class}`} width={width} height={height} xmlns="http://www.w3.org/2000/svg">
            <line x1={lineCenter} y1={height} x2={lineCenter} y2={arrowHeadHeight - 1} strokeWidth={lineWidth} markerEnd="url(#arrowhead)" />
            <polygon strokeWidth={0} points={`0,${arrowHeadHeight} ${lineCenter},0 ${width},${arrowHeadHeight}`} />
        </svg>;
}
// Varian poligon mempertahankan bentuk viewBox lama tanpa wrapper SVG baru.
Arrow.points = (from, to, orientasi) => titikKePoints(titikPanah(from, to, orientasi));
Arrow.poligon = (atribut) => createElement("polygon", atribut);
export { Arrow };
