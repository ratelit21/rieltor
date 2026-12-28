// Display-only furniture using the original drawing footprints. Dimensions in source plan pixels
// (95.7854 px/m); each illustrative fitting is distinct, not part of the solar solver.
export function furnishings(){
 const out=[], B=(id,l,t,r,b,z0,z1,col,round=1.5)=>out.push({id,bounds:[l,t,r,b],bottom:z0,top:z1,col,round}), E=(id,l,t,r,b,z0,z1,col)=>out.push({id,bounds:[l,t,r,b],bottom:z0,top:z1,col,ellipsoid:true});
 const oak=[158,113,80],darkoak=[109,79,61],wal=[133,90,66],linen=[210,203,185],linen2=[224,215,196],sage=[111,130,113],cream=[230,222,204],stone=[223,210,185],ash=[183,160,132],steel=[139,145,143],brass=[172,139,92],char=[66,61,57],screen=[53,57,58],cer=[243,239,222],voidc=[96,99,94];
 // Kitchen run [59.387,59.387–446.36,116.858]; 0.60 m deep, ~0.94 m high.
 B('kitchen toe kick',62,62,443,110,0,9,darkoak,1); 
 for(let [i,l,r] of [[0,60,114],[1,115,175],[2,176,229],[3,230,285],[4,286,361],[5,362,445]]){
   B('cabinet carcass',l,60,r,115,9,83,i===1?wal:sage,1.3);
   if(i===1){B('oven inset',l+3,113,r-3,117,30,72,char,1.5);B('oven glazed door',l+6,117,r-6,118,36,65,screen,.5);B('oven handle',l+7,117,r-7,120,67,70,steel,1)}
   else{B('cabinet face',l+2,112,r-2,117,12,81,i===4?ash:sage,1.5);B('brushed handle',l+10,117,l+27,119,72,74,brass,.8)}
 }
 B('limestone worktop',59.5,59.5,445.8,116.7,83,90,stone,2);
 B('induction cooktop',127,75,163,105,90,91.4,char,.7);
 for(let [x,y] of [[135,82],[153,82],[135,99],[153,99]]){E('burner rim',x-6,y-6,x+6,y+6,91.4,92.9,steel);E('burner glass',x-4.9,y-4.9,x+4.9,y+4.9,92.7,93.1,char)}
 E('sink stainless rim',382,72,414,104,89.7,92.5,steel);E('sink inner bowl',385,75,411,101,92,93.4,voidc);
 E('sink drain',396,86,400,90,93.4,93.7,steel);B('tap upright',407,65,411,69,90,105,brass,1.8);B('tap reach',408,66,410,83,102,105,brass,1.3);
 // Low wall console matches long original footprint. Compact coffee table occupies original
 // table contour (no fabricated dining table/chairs outside original drawing).
 B('console recessed foot',64,179,112,505,0,7,darkoak,1);B('console walnut carcass',60,174.8,116.5,508.7,7,32,oak,2);
 for(let j=178;j<495;j+=60){B('console panel',112,j,116.6,Math.min(506,j+55),9,29,ash,1);B('console handle',116.4,j+20,118,j+33,26,28,brass,.6)}
 B('TV console stone top',59.5,174.5,116.8,509.2,32,36,stone,2);B('TV foot',70,288,91,380,36,38,char,1);B('TV screen housing',69,268,75,398,41,95,char,2);B('TV panel',74,271,76,395,44,92,screen,.8);
 // Sofa [145.594,418.582–346.743,500]. Back faces the south exterior wall as in plan.
 for(let x of [151,333])for(let y of [424,488])B('sofa walnut foot',x,y,x+7,y+7,0,8,darkoak,1.2);
 B('sofa rounded frame',146,419,347,499,8,35,linen,5);B('sofa back upholstered',147,478,346,499,28,68,linen,5);
 B('left upholstered arm',146,419,163,499,27,60,linen,5);B('right upholstered arm',330,419,347,499,27,60,linen,5);
 for(let [l,r] of [[165,217],[220,272],[275,328]]){B('separate soft seat cushion',l,422,r,477,34,46,linen2,4);B('separate back cushion',l,465,r,487,44,65,linen2,5)}
 B('olive scatter cushion',173,451,195,474,46,60,sage,6);B('warm leather scatter cushion',295,451,318,473,46,60,wal,6); 
 // Coffee table [174.33,332.375–270.115,389.847].
 for(let x of [182,255])for(let y of [339,377])B('table walnut leg',x,y,x+6,y+6,0,39,darkoak,1.2);
 B('rounded coffee table',175,333,269,389,39,45,oak,5);B('small book',197,349,219,362,45,47,cream,.8);B('book cover',196,348,220,363,47,48,sage,.7);E('small ceramic bowl',233,347,249,363,45,51,cer);
 // Bed [795.019,61.303–938.697,223.18]. Textile stack, no wardrobe invented.
 for(let x of [801,926])for(let y of [67,211])B('bed legs',x,y,x+8,y+8,0,8,wal,1.4);
 B('bed platform',795.5,62,938.4,222.8,8,29,oak,3);B('bed headboard',795.7,61.5,938.3,72,24,76,ash,3);
 B('thick mattress',799,71.5,935,220,28,45,cream,6);B('padded bed sheet',800,73,934,219,44,48,linen2,5);
 B('duvet soft sage fabric',798.2,115,935.8,221.5,46,54,sage,6);B('duvet folded band',799,113,935,128,50,57,[145,154,128],4);B('duvet foot fold',801,203,933,220,50,56,[125,143,120],3);
 for(let [l,r] of [[805,864],[870,929]])B('bed pillow',l,75,r,108,48,62,cer,8);
 // Wash basin [630.268,314.176–687.739,357.28].
 B('vanity recessed toe',633,317,685,352,0,7,darkoak,1);B('vanity cabinet',631,315,687,356,7,72,oak,2);
 B('vanity drawer front',633,353,685,357,14,66,ash,1);B('vanity pull',650,356,668,359,58,60,brass,1);
 B('vanity counter',630.4,314.4,687.5,357,72,77,stone,2);
 E('ceramic vessel lip',643,320,675,350,77,85,cer);E('basin interior',648,324,670,346,84.6,85.6,voidc);E('basin drain',657,332,661,336,85.6,86.2,steel);
 B('vanity tap upright',655,316,659,320,77,93,steel,1.7);B('vanity tap spout',655,317,659,330,90,93,steel,1);
 // Toilet [897.51,308.429–938.697,362.069]. Sculpted bowl, distinct cistern.
 B('toilet cistern',899,309,937,323,25,72,cer,3);E('cistern flush',915,313,922,319,71,73,steel);
 E('toilet pedestal',908,326,929,354,0,30,cer);E('toilet bowl body',902,322,934,361,23,43,cer);E('seat ring',902,321,934,361,42,46,cer);E('recessed bowl',908,326,928,356,45.4,46.6,voidc);
 // Shower tray [857.28,426.245–938.697,507.663]. Section exposes tray; no opaque
 // glass panel inserted that would hide the evening floor patch.
 B('shower plinth',857.5,426.5,938.5,507.5,0,9,stone,2);B('porcelain tray',860,429,936,505,8,12,cer,3);
 B('tray west rim',857.7,427,862,507,10,16,cer,1.5);B('tray south rim',858,502,938,507,10,16,cer,1.5);
 B('tray east rim',934,427,938,507,10,16,cer,1.5);B('tray north rim',858,427,938,431,10,16,cer,1.5);
 E('shower drain',908,474,918,484,12,13,steel);
 B('cut shower wall rail',932,434,936,438,12,63,steel,1.1);B('shower mixer',925,434,937,439,38,43,steel,1.5);B('shower arm',924,434,935,438,60,63,steel,1);
 return out;
}
