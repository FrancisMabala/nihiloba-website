export const cartonPresets=[
 {key:'small',length_cm:40,width_cm:30,height_cm:30,image:'/images/meda/cartons/small.svg'},
 {key:'medium',length_cm:60,width_cm:40,height_cm:40,image:'/images/meda/cartons/medium.svg'},
 {key:'large',length_cm:80,width_cm:50,height_cm:50,image:'/images/meda/cartons/large.svg'},
 {key:'extraLarge',length_cm:100,width_cm:60,height_cm:60,image:'/images/meda/cartons/extra-large.svg'},
] as const;

export const baggageTypes=[
 {key:'suitcase',image:'/images/meda/bagages/suitcase.svg'},
 {key:'travelBag',image:'/images/meda/bagages/travel-bag.svg'},
 {key:'backpack',image:'/images/meda/bagages/backpack.svg'},
 {key:'carton',image:'/images/meda/bagages/carton.svg'},
] as const;

export const categoryArt={
 luggage:'/images/meda/categories/luggage.webp',
 airport:'/images/meda/categories/airport.webp',
 container:'/images/meda/categories/container.webp',
} as const;
