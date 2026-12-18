const COLORS={
  'north-phoenix':'#7dcea0',
  'west-valley':'#f0d78c',
  'east-valley':'#f0b27a',
  'south-west-phoenix':'#85c1e9'
};

function pinText(value){
  return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

function showMapError(message){
  const el=document.querySelector('[data-map]');
  if(el&&!el.querySelector('.gmap-fail'))el.insertAdjacentHTML('beforeend',`<p class="gmap-fail">${message}</p>`);
}

window.gm_authFailure=function(){
  showMapError('The map could not load. Use Directions on a listing to open Google Maps.');
};

window.initStorageMap=function(){
  const el=document.querySelector('[data-map]');
  const raw=document.querySelector('[data-map-pins]');
  if(!el||!raw||!window.google||!google.maps)return;
  let pins=[];
  try{pins=JSON.parse(raw.textContent)}catch(e){showMapError('The map could not load.');return}
  const focus=pins.filter(pin=>pin.on);
  const bounds=new google.maps.LatLngBounds();
  const map=new google.maps.Map(el,{
    mapTypeControl:false,
    streetViewControl:false,
    fullscreenControl:true,
    clickableIcons:false,
    gestureHandling:'cooperative'
  });
  const info=new google.maps.InfoWindow();
  for(const pin of pins){
    const marker=new google.maps.Marker({
      map,
      position:{lat:pin.lat,lng:pin.lon},
      title:pin.name+', '+pin.city,
      zIndex:pin.on?2:1,
      icon:{
        path:google.maps.SymbolPath.CIRCLE,
        scale:pin.on?9:6,
        fillColor:COLORS[pin.area]||'#7dcea0',
        fillOpacity:pin.on?1:0.4,
        strokeColor:'#ffffff',
        strokeWeight:2
      }
    });
    marker.addListener('click',()=>{
      info.setContent(`<p class="gmap-pop"><a href="/facilities/${pinText(pin.id)}/">${pinText(pin.name)}</a><span>${pinText(pin.city)}</span></p>`);
      info.open({map,anchor:marker});
    });
    if(pin.on)bounds.extend(marker.getPosition());
  }
  if(!focus.length)return;
  if(focus.length===1){
    map.setCenter(bounds.getCenter());
    map.setZoom(14);
    return;
  }
  map.fitBounds(bounds,{top:48,right:48,bottom:48,left:48});
  google.maps.event.addListenerOnce(map,'idle',()=>{
    if(map.getZoom()>12)map.setZoom(12);
  });
};
