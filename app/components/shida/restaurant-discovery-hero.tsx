import {marketName} from "../../lib/public-markets";
import {IllustratedMarketplaceHero,MarketArtwork} from './illustrated-marketplace-hero';
import {RESTAURANTS_SLOGAN} from '../../lib/brand';
import {restaurantDiscoveryFinalCopy} from '../../lib/restaurant-discovery-final-copy';
import type {RestaurantLocale} from '../../services/shida/restaurants-client';

export function RestaurantDiscoveryHero({locale}:{locale:RestaurantLocale}){return <IllustratedMarketplaceHero title={marketName(locale,"restaurants")} slogan={RESTAURANTS_SLOGAN} intro={restaurantDiscoveryFinalCopy[locale].intro} tone="food" art={<MarketArtwork file="plat" className="rd-meal-art"/>}/>}
