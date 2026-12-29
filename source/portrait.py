"""Head, ears, swept hair and hairline. Local Y-up coordinates in metres."""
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
# A continuous combed surface. Flow lines sweep from an offset part
# through the longer crown and flatten into the sides above the ears.
rows=[]
N=240
for j in range(57):
    v=j/56
    row=[]
    for i in range(N):
        u=i*2*pi/N
        a=u-1.65*(1-v)+.18*sin(u+1.3)*sin(pi*v)
        back=max(0,sin(a))
        front=max(0,-sin(a))
        line=1.74+.70*back**1.5-.37*front+.04*sin(4*a+.6)
        phase=19*u+.8*sin(5*u)+.35*sin(9*u+v)+.7*sin(2*u+3*v)
        fine=57*u+1.9*sin(5*u)+.45*sin(12*u+v)
        strand=.5+.5*cos(phase)
        t=.003+v*(line+.036*strand+.014*sin(fine))
        edge=ease((v-.79)/.21)
        groove=(.005*(strand**.6-.48)+.0016*cos(fine)+.002*sin(8*u))*sin(t)**.65
        radius=.143+.014*front-.013*ease((v-.45)/.5)-.012*edge+groove
        if j==56:radius-=.018
        x=radius*cos(a)*sin(t)-.039*(1-v)**2
        z=-.032+(radius+.009)*sin(a)*sin(t)-.058*(1-v)**2
        y=1.708+(.153+.034*(1-v)+groove)*cos(t)+.039*front*sin(t)**2+.008*cos(a)*sin(t)
        shade=(.68+.36*strand+.095*cos(fine)+.055*sin(87*u))*(1-.28*edge)
        w=.48*front*ease(v*4)*ease((1-v)*6)
        idx=add((x,y,z),'211e29',{head:1-w,hair_tip:w},shade)
        uv_custom[idx]=(i/N*3,v)
        row.append(idx)
    rows.append(row)
skin(rows)
