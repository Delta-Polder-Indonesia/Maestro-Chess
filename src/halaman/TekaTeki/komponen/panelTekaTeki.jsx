/**
 * Router panel kanan-atas teka-teki.
 * Setiap mode punya file panel visualnya sendiri agar mudah diedit terpisah.
 */
import PanelKilat from "../kilat/PanelKilat.jsx";
import PanelTekaTekiBiasa from "../biasa/PanelTekaTekiBiasa.jsx";
import PanelBertahan from "../bertahan/PanelBertahan.jsx";
import PanelRentetan from "../rentetan/PanelRentetan.jsx";
import PanelHarian from "../harian/PanelHarian.jsx";
import PanelKesalahan from "../kesalahan/PanelKesalahan.jsx";

export default function PanelTekaTeki(props) {
  const { sesi } = props;
  if (sesi.rush) return <PanelKilat {...props} />;
  if (sesi.bertahan) return <PanelBertahan {...props} />;
  if (sesi.rentetan) return <PanelRentetan {...props} />;
  if (sesi.harian) return <PanelHarian {...props} />;
  if (sesi.kesalahan) return <PanelKesalahan {...props} />;
  return <PanelTekaTekiBiasa {...props} />;
}
