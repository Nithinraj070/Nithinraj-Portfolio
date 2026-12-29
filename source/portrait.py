"""Head, ears, soft waves and hairline. Local Y-up coordinates in metres."""
finish('skin')
# Cross-sections follow the mandible and cheek. Sculpt the bridge and lips
# directly into the same surface, avoiding intersecting spheres at the chin.
sections=[
    (1.46,.002,.074,.076),(1.49,-.006,.071,.074),(1.517,-.014,.068,.071),
    (1.536,-.021,.068,.077),(1.548,-.035,.071,.089),(1.56,-.047,.076,.101),
    (1.575,-.052,.085,.106),(1.593,-.052,.097,.111),(1.611,-.05,.108,.116),
    (1.624,-.046,.115,.123),(1.637,-.045,.118,.124),(1.647,-.044,.119,.123),
    (1.661,-.044,.12,.121),(1.677,-.042,.121,.126),(1.693,-.041,.122,.128),
    (1.716,-.035,.119,.126),(1.74,-.032,.112,.118),(1.774,-.03,.092,.096),
    (1.803,-.03,.057,.069),(1.817,-.03,.018,.024)]
rows=[]
# Interpolate the jaw and cheeks before displacing the bridge of the nose.
def refine(profile,steps=3):
    for i in range(len(profile)-1):
        a,b,c,d=[profile[max(0,min(len(profile)-1,i+k))] for k in (-1,0,1,2)]
        for j in range(steps):
            t=j/steps
            yield tuple(.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t**3) for p,q,r,s in zip(a,b,c,d))
    yield profile[-1]
for y,z,rx,rz in refine(sections):
    row=[]
    for i in range(64):
        a=2*pi*i/64
        x=rx*sin(a)
        front=max(cos(a),0)**3
        nose= .012*math.exp(-((y-1.627)/.016)**2-(x/.019)**2)
        ridge= .008*math.exp(-((y-1.648)/.032)**2-(x/.013)**2)
        socket=.006*math.exp(-((y-1.656)/.013)**2-((abs(x)-.051)/.025)**2)
        lip=.006*math.exp(-((y-1.594)/.008)**2-(x/.034)**2)
        shade=.94+.13*front-.18*math.exp(-((y-1.555)/.021)**2)
        # Blend from neck to skull on one continuous surface, keeping the
        # under-chin contour local to the front third of each cross section.
        jaw=math.exp(-((y-1.55)/.014)**2)*front
        weight=ease((y-1.505)/.091)
        row.append(add((x,y-.009*jaw,z-rz*signed(cos(a),.94)-.012*jaw+front*(socket-nose-ridge-lip)),skinTone,{neck:1-weight,head:weight},shade))
    rows.append(row)
skin(rows)
for s in (-1,1):
    # Slightly flushed concha with a raised helix and interior cartilage.
    ear=[]
    for j,(r,depth,tint) in enumerate([(1,.105,'bc724a'),(.97,.122,'de8953'),(.76,.128,'dd8251'),(.61,.124,'a15339'),(.38,.121,'9e4f36'),(.06,.12,'ae5a3b')]):
        ear.append([add((s*(depth+.005*cos(a)),1.637+.033*r*cos(a),-.029+.02*r*sin(a)+.007*r*cos(a)),tint,head) for a in [i*pi/10 for i in range(20)]])
    skin(ear)
    cord(head,'dd8152',[(s*.126,1.625,-.038),(s*.127,1.636,-.029),(s*.127,1.648,-.029),(s*.128,1.652,-.02)],[.002,.0035,.003,.001])
    finish('hair')
    cord(head,'352329',[(s*.02,1.676,-.167),(s*.04,1.68,-.162),(s*.064,1.681,-.151),(s*.085,1.677,-.138)],[.001,.004,.004,.0004])
    cord(head,'211825',[(s*.027,1.654,-.162),(s*.048,1.652,-.154),(s*.064,1.654,-.148),(s*.079,1.657,-.136)],[.0006,.0023,.0026,.0006])
    finish('skin')
cord(head,'9f4b3a',[(-.027,1.594,-.163),(0,1.593,-.17),(.027,1.594,-.163)],[.0006,.0012,.0006])

finish('hair')
hair_tip=joint("Fringe",(0,1.774,-.01),head)
# Close-cut nape, a side part and a loose crown. Every curl follows its
# own arc along the scalp, burying the root and folding the tip back in.
rng=random.Random(732)
def hairline(a):
    return 1.79+.7*max(0,sin(a))**1.4-.26*max(0,-sin(a))+.042*sin(5*a)
def scalp(a,t):
    edge=ease((t/hairline(a)-.62)/.38)
    wave=.003*sin(a*5+2*t)*sin(t)**2+.002*sin(a*9-4*t)*sin(t)
    sh=.143-.017*edge+wave
    return V((sh*cos(a)*sin(t),1.702+.147*cos(t)+.011*sin(t)*cos(a+.7),-.034+(sh+.009)*sin(a)*sin(t)))
rows=[]
for j in range(24):
    row=[]
    for i in range(72):
        a=i*pi/36
        t=hairline(a)*(.003+.997*j/23)
        p=scalp(a,t)
        if j==23:p-=V((cos(a),0,sin(a)))*.015
        row.append(add(p,'181520',head,.7+.32*sin(t)+.055*sin(a*27+4*t)))
    rows.append(row)
skin(rows)
def curl(parent,points,width,hue,sides=8):
    rows=[]
    axis=V((0,1,0))
    for i,p in enumerate(points):
        u=i/(len(points)-1)
        tangent=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        if abs(axis.dot(tangent))>.995:axis=V((1,0,0))
        lateral=tangent.cross(axis).normalized()
        axis=lateral.cross(tangent).normalized()
        radius=width*(.19+.86*sin(pi*u)**.76)*(1-.35*u**4)
        row=[]
        for k in range(sides):
            b=2*pi*k/sides
            q=p+radius*(lateral*cos(b)+axis*.88*sin(b))
            idx=add(q,hue,parent,.81+.19*sin(pi*u)+.04*cos(3*b))
            uv_custom[idx]=(k/sides,u)
            row.append(idx)
        rows.append(row)
    skin(rows)
for ring,(latitude,count) in enumerate(((.15,4),(.43,10),(.72,15),(1.02,18),(1.32,22),(1.58,20),(1.84,12),(2.08,8))):
    for i in range(count):
        a=2*pi*(i+rng.uniform(-.22,.22)+ring*.45)/count
        t=latitude+rng.uniform(-.09,.09)
        if t>hairline(a)-.115:continue
        p=scalp(a,t)
        normal=V((cos(a)*sin(t),cos(t),sin(a)*sin(t)))
        side=V((-sin(a),0,cos(a)))
        down=V((cos(a)*cos(t),-sin(t),sin(a)*cos(t)))
        angle=rng.uniform(-.8,.48)+.46*cos(a)
        along=side*cos(angle)+down*sin(angle)
        cross=down*cos(angle)-side*sin(angle)
        fullness=1-.63*ease((t-.87)/.9)
        w=rng.uniform(.015,.023)*fullness
        r=rng.uniform(.026,.043)*fullness
        height=rng.uniform(.012,.023)*fullness
        arc=rng.uniform(2.6,4.4)
        phase=rng.uniform(-.5,.5)
        parent=hair_tip if sin(a)<-.42 and t<1.68 else head
        points=[]
        for j in range(14):
            u=j/13
            f=arc*(u-.5)+phase
            points.append(p+along*(r*sin(f))+cross*(r*.62*cos(f))+
                          normal*((height+.017)*sin(pi*u)**.8-.017-.006*u))
        curl(parent,points,w,rng.choice(['181521','201b26','231d26','1c1924','161521','28202b']))
        if rng.random()<.82 and t<1.6:
            fine=[pt+normal*(w*.83+.003*sin(pi*j/13))+cross*w*.35 for j,pt in enumerate(points)]
            curl(parent,fine,.00125,'392c31',5)
