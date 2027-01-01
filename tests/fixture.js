// Sample data only. Titles come from the app's own public starter list; nothing private.
// Photos are 400px Creative Commons ones; photo-credits.json names the photographers.
const P=require('./photos.json'),b64=f=>P[f];
const L=(name,lat,lng,addr)=>({name,lat,lng,...(addr?{addr}:{})});
const mem=[
 ['m1','2026-12-19','Garden Lights, the cold one',['lights_05','lights_02','lights_06'],[L('Atlanta Botanical Garden',33.7901,-84.3722,'1345 Piedmont Ave NE, Atlanta')]],
 ['m2','2026-12-06','Buford Highway food crawl',['noodle_04','noodle_10','noodle_17','ice_08'],[L('Noodle stop',33.8893,-84.2846),L('Dumplings, round two',33.8792,-84.2961),L('Ice cream after',33.8611,-84.3111)]],
 ['m3','2026-11-21','Clay night at MudFire',['clay_00','clay_11','clay_06','clay_05'],[L('MudFire',33.7946,-84.2793)]],
 ['m4','2026-11-07','Panther Creek, the long way round',['falls_05','trail_05','trail_06','falls_07'],[L('Panther Creek Trailhead',34.6970,-83.4180)]],
 ['m5','2026-10-24','Blue Ridge railway',['rail_03','rail_14','cabin_04'],[L('Blue Ridge Depot',34.8640,-84.3241)]],
 ['m6','2026-10-10','Dinosaurs after dark',['dino_13','dino_14','dino_06'],[L('Fernbank Museum',33.7745,-84.3280)]],
 ['m7','2026-09-19','Farmers market, then pretzels',['market_00','market_08','bagel_18','bagel_07'],[L('Grant Park',33.7373,-84.3722),L('Home',33.7600,-84.3500)]],
 ['m8','2026-08-12','Perseids from the dock',['night_10','night_12','cabin_15'],[]],
 ['m9','2026-06-20','Aquarium, slowly',['aqua_04','aqua_19','aqua_09'],[L('Georgia Aquarium',33.7634,-84.3951)]],
 ['m10','2026-05-02','Azaleas, one week late',['bloom_14','bloom_06'],[]],
 ['m11','2026-04-11','Vinyl listening room',['vinyl_09','vinyl_03'],[]],
];
const refl={m2:{A:'You said you were full after the second bowl and then ordered the third. Best parking lot in Atlanta. The lady at the dumpling place remembered us from last time.',B:'I was full. The third bowl was research. Next time we start with the ice cream.'},
 m1:{A:'',B:''}};
const dates=mem.map(([id,day,title,,locs],i)=>({id,title,day,locs,refl:refl[id]||{A:'',B:''},coverId:null,trash:null,created:1e12-i,blind:id==='m1',sealed:id==='m1'?{B:1}:undefined}));
const photos=[];let n=0;
mem.forEach(([id,,,ps])=>ps.forEach((f,i)=>photos.push({id:'p'+(++n),dateId:id,f,fullId:'f'+n,created:1e12+n,order:i,...(f==='noodle_17'?{kind:'clip',secs:3}:{})})));
['sunset_15','sunset_13','lights_16','date_15','falls_04','cabin_16'].forEach(f=>photos.push({id:'p'+(++n),dateId:'_album',f,fullId:'f'+n,created:1e12+n}));
['draw_18','draw_19','draw_00'].forEach(f=>photos.push({id:'p'+(++n),dateId:'c1',f,fullId:'f'+n,created:1e12+n}));
const D=(id,title,category,o={})=>({id,title,category,desc:'',when:null,until:null,loc:null,notes:{A:'',B:''},did:[],created:1e12-parseInt(id.slice(1)),...o});
const ideas=[
 D('i1','Comedy show','Arts & culture',{when:'2026-12-27',loc:L('Dad’s Garage',33.7537,-84.3650)}),
 D('i2','Getaway cabin','Day trip',{when:'2027-01-16',until:'2027-01-18',desc:'- Firewood\n- Board games\n- The good coffee'}),
 D('i3','Movie nights 🎬','At home',{desc:'The watchlist:\n- Fantastic Mr. Fox\n- The Wild Robot\n- Knives Out\n- Isle of Dogs\n- Before Sunrise\n- anything Ghibli\n- La La Land\n- Project Hail Mary',done:{'Knives Out':1.76e12,'Isle of Dogs':1.75e12},notes:{A:'',B:'Mr. Fox first. Not negotiable.'}}),
 D('i4','Indoor skydiving','Adventure'),
 D('i5','Cloudland Canyon hike','Outdoors',{loc:L('Cloudland Canyon State Park',34.8360,-85.4840)}),
 D('i6','Ice cream making potato','At home'),
 D('i7','Oakland Cemetery','Outdoors',{loc:L('Oakland Cemetery',33.7480,-84.3715)}),
 D('i8','Ruby Chow’s','Food & drink'),
 D('i9','Roller skating','Adventure',{desc:'Skate shortlist: RB Cruiser · Zetrablade · Oxelo MF500'}),
 D('i10','Bamboo forest hike','Outdoors',{loc:L('East Palisades Trailhead',33.8770,-84.4450),desc:'East Palisades bamboo forest on the Chattahoochee'}),
 D('i11','Stargazing / meteor shower','Outdoors',{did:[1.7866e12]}),
 D('i12','Clay night / pottery class','Arts & culture',{did:[1.795e12]}),
 D('i13','Buford Highway food crawl 🤣','Food & drink',{did:[1.78e12,1.7965e12],desc:'Pretty much all of it'}),
 D('i14','Paris Banh Mi','Food & drink'),D('i15','Arabia Mountain hike','Outdoors',{loc:L('Arabia Mountain',33.664,-84.116)}),
 D('i16','SCAD','Arts & culture'),D('i17','Flying Biscuit','Food & drink'),D('i18','Bagels','At home'),
];
const at=(m,d=1)=>Date.UTC(2026,m-1,d,17);
const G=(id,title,kind,o={})=>({id,title,kind,year:2026,target:null,items:[],ticks:{},log:[],created:at(1,+id.slice(1)),...o});
const goals=[
 G('g1','Take a trip abroad','once',{ticks:{done:at(3,3)}}),
 G('g2','Try 12 new restaurants','number',{target:12,log:[1,2,4,7,10].map(m=>({t:at(m,9),n:1}))}),
 G('g3','A phone-free date','monthly',{ticks:{1:at(1,20),2:at(2,20),4:at(4,20)}}),
 G('g4','See these parks','list',{items:['Providence Canyon','Tallulah Gorge','Sweetwater Creek'],ticks:{'Tallulah Gorge':at(5,5)}}),
 G('g5','Save for the cabin','number',{target:3000,log:[{t:at(2),n:1000},{t:at(6),n:250}]}),
];
module.exports={dates,photos,ideas,goals,b64,settings:{homes:[{label:'Soccerboy HQ',lat:33.7600,lng:-84.3500,addr:null},{label:'Chair Palace',lat:33.8000,lng:-84.4200,addr:null}]},colls:[{id:'c1',title:'Drawings from the dream',desc:'',coverId:null,created:1}]};
