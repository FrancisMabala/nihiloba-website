import {safePublicImageUrl} from "../../lib/safe-public-url";
import {MarketplaceImage} from "./marketplace-image";
export function ProfessionalAvatar({name,photo}:{name:string;photo?:string|null}){
 return <div className="professional-avatar"><MarketplaceImage src={safePublicImageUrl(photo)} alt={name} fallback={name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()} sizes="(max-width:600px) 76px, 132px"/></div>;
}
