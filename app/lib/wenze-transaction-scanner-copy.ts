import type {WenzeLocale} from "./wenze-copy";

export const transactionScannerCopy: Record<WenzeLocale, {
  title: string; back: string; help: string; guide: string; invalid: string;
  timeout: string; denied: string; missing: string; secure: string; failed: string;
}> = {
  en: {
    title: "Scan a transaction QR code", back: "Back to transaction", help: "Scan either participant’s QR code or enter the order reference below. Scanning never confirms payment or receipt.",
    guide: "Point the rear camera at the full transaction QR code.", invalid: "This is not a SHIDA transaction QR code. Enter the order reference below.",
    timeout: "No transaction QR code was read. Try again or enter the reference.", denied: "Camera access was denied. Allow it in browser settings or enter the reference.",
    missing: "No usable camera was found. Enter the order reference.", secure: "Camera scanning requires a secure connection and supported browser. Enter the reference instead.",
    failed: "The camera could not start. Try again or enter the order reference.",
  },
  fr: {
    title: "Scanner un QR de transaction", back: "Retour à la transaction", help: "Scannez le QR de l’un ou l’autre participant ou saisissez la référence ci-dessous. Le scan ne confirme ni le paiement ni la réception.",
    guide: "Cadrez le QR de transaction entier avec la caméra arrière.", invalid: "Ce QR ne correspond pas à une transaction SHIDA. Saisissez la référence ci-dessous.",
    timeout: "Aucun QR de transaction lu. Réessayez ou saisissez la référence.", denied: "Accès caméra refusé. Autorisez-le dans le navigateur ou saisissez la référence.",
    missing: "Aucune caméra utilisable. Saisissez la référence de la commande.", secure: "Le scan nécessite une connexion sécurisée et un navigateur compatible. Saisissez plutôt la référence.",
    failed: "La caméra n’a pas démarré. Réessayez ou saisissez la référence.",
  },
  ln: {
    title: "Tángá QR ya transaction", back: "Zongá na transaction", help: "Tángá QR ya moto moko kati na bango mibale to komá nimero ya komande awa na nse. Kotánga QR endimisi lifuti to bozwí te.",
    guide: "Lakisa QR mobimba ya transaction na kamera ya sima.", invalid: "Oyo ezali QR ya transaction SHIDA te. Komá nimero ya komande awa na nse.",
    timeout: "QR ya transaction etangami te. Meka lisusu to komá nimero.", denied: "Kamera epekisami. Ndima yango na navigateur to komá nimero.",
    missing: "Kamera ya kosalela ezali te. Komá nimero ya komande.", secure: "Kotángá na kamera esengeli boyokani ya kobatela mpe navigateur oyo ekoki. Komá nimero.",
    failed: "Kamera ebandi te. Meka lisusu to komá nimero ya komande.",
  },
  sw: {
    title: "Changanua QR ya muamala", back: "Rudi kwenye muamala", help: "Changanua QR ya mshiriki yeyote au andika rejea ya agizo hapa chini. Kuchanganua hakuthibitishi malipo wala kupokea bidhaa.",
    guide: "Elekeza kamera ya nyuma kwenye QR yote ya muamala.", invalid: "Hii si QR ya muamala wa SHIDA. Andika rejea ya agizo hapa chini.",
    timeout: "Hakuna QR ya muamala iliyosomwa. Jaribu tena au andika rejea.", denied: "Ruhusa ya kamera imekataliwa. Ruhusu kwenye kivinjari au andika rejea.",
    missing: "Hakuna kamera inayopatikana. Andika rejea ya agizo.", secure: "Kuchanganua kunahitaji muunganisho salama na kivinjari kinachofaa. Andika rejea badala yake.",
    failed: "Kamera haikuanza. Jaribu tena au andika rejea ya agizo.",
  },
};
