/**
 * Router panel kanan-atas teka-teki.
 * Setiap mode punya file panel visualnya sendiri agar mudah diedit terpisah.
 */
import PanelKilat from "../Teka-Teki Kilat/PanelKilat.jsx";
import PanelTekaTekiBiasa from "../Teka-Teki/PanelTekaTekiBiasa.jsx";
import PanelBertahan from "../panel/PanelBertahan.jsx";
import PanelRentetan from "../panel/PanelRentetan.jsx";
import PanelHarian from "../panel/PanelHarian.jsx";
import PanelKesalahan from "../panel/PanelKesalahan.jsx";

export default function PanelTekaTeki(props) {
  const { sesi } = props;
  if (sesi.rush) return <PanelKilat {...props} />;
  if (sesi.bertahan) return <PanelBertahan {...props} />;
  if (sesi.rentetan) return <PanelRentetan {...props} />;
  if (sesi.harian) return <PanelHarian {...props} />;
  if (sesi.kesalahan) return <PanelKesalahan {...props} />;
  return <PanelTekaTekiBiasa {...props} />;
}
