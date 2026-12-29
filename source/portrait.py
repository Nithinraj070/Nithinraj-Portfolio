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
        nose= .014*math.exp(-((y-1.627)/.013)**2-(x/.019)**2)
        ridge= .008*math.exp(-((y-1.648)/.032)**2-(x/.013)**2)
        socket=.006*math.exp(-((y-1.656)/.013)**2-((abs(x)-.051)/.025)**2)
        lip=.004*math.exp(-((y-1.594)/.008)**2-(x/.034)**2)
        shade=.94+.13*front-.18*math.exp(-((y-1.555)/.021)**2)
        # Blend from neck to skull on one continuous surface, keeping the
        # under-chin contour local to the front third of each cross section.
        jaw=math.exp(-((y-1.55)/.014)**2)*front
        weight=ease((y-1.505)/.091)
        row.append(add((x,y-.012*jaw,z-rz*signed(cos(a),.94)-.018*jaw+front*(socket-nose-ridge-lip)),skinTone,{neck:1-weight,head:weight},shade))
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
    # Narrow almond lids wrap around the cheek plane.
    finish('paper')
    egg(head,'fae6c5',(s*.056,1.654,-.151),(.022,.009,.004),20,9,quat(0,-s*.43,0))
    finish('hair')
    egg(head,'38231d',(s*.051,1.655,-.158),(.008,.009,.0035),16,8)
    egg(head,'100e1b',(s*.051,1.656,-.161),(.005,.006,.002),14,7)
    egg(head,'fff1bc',(s*.049,1.659,-.163),(.0018,.0018,.001),9,5)
    cord(head,'1e1420',[(s*.031,1.656,-.165),(s*.048,1.664,-.161),(s*.062,1.665,-.155),(s*.081,1.662,-.139),(s*.086,1.666,-.136)],[.0003,.002,.0027,.002,.0002],7)
    finish('skin')
    cord(head,'934a32',[(s*.009,1.619,-.184),(s*.016,1.618,-.179),(s*.02,1.621,-.173)],[.0003,.0013,.0002])
cord(head,'9f4b3a',[(-.027,1.594,-.163),(0,1.593,-.17),(.027,1.594,-.163)],[.0006,.0012,.0006])

finish('hair')
hair_tip=joint("Fringe",(0,1.774,-.01),head)
# Dark underlayer behind the overlapping locks, cut back at the temple.
rng=random.Random(740)
def scalp(a,t,lift=0):
    n=V((cos(a)*sin(t),cos(t),sin(a)*sin(t)))
    return V((.128*n.x,1.698+.143*n.y,-.034+.137*n.z))+n*lift
def boundary(a):
    return 1.79+.73*max(0,sin(a))**1.6-.38*max(0,-sin(a))
rows=[]
for j in range(19):
    row=[]
    for i in range(72):
        a=i*pi/36
        row.append(add(scalp(a,.005+j/18*boundary(a),-.012 if j==18 else 0),'151420',head))
    rows.append(row)
skin(rows)

# Each blade has a soft ridged cross section and its own free tip.
# Thin companion strands diverge from the same roots into the rim light.
def blade(path,width,hue,weight,thin=False):
    rows=[]
    for j,(p,n) in enumerate(path):
        t=j/(len(path)-1)
        tangent=path[min(j+1,len(path)-1)][0]-path[max(0,j-1)][0]
        side=tangent.cross(n).normalized()
        normal=side.cross(tangent).normalized()
        w=width*(.26+.86*sin(pi*t)**.64)*(1-t**3)+.00009
        row=[]
        for b in ([-1,0,1] if thin else [-1,-.78,-.43,-.18,.18,.56,.85,1]):
            q=p+side*w*b+normal*w*(1-b*b)*.36
            k=weight*ease(t)
            idx=add(q,hue,{head:1-k,hair_tip:k},.68+.28*(1-b*b)+.08*cos(b*11))
            uv_custom[idx]=((b+1)*.14,t)
            row.append(idx)
        rows.append(row)
    for ra,rb in zip(rows,rows[1:]):
        for k in range(len(ra)-1):
            faces.append((ra[k],rb[k],rb[k+1],ra[k+1]))

def lock(track,width,weight):
    blade(track,width,rng.choice(['211d26','1e1c27','26212b','191925','24202a']),weight)
    for _ in range(rng.choice([1,2,2,3])):
        spread=rng.uniform(-1.3,1.3)
        lift=rng.uniform(.001,.011)
        trail=[]
        for j,(p,n) in enumerate(track):
            t=j/(len(track)-1)
            direction=track[min(j+1,len(track)-1)][0]-track[max(0,j-1)][0]
            offset=direction.cross(n).normalized()*spread*width*(.6+.55*t)
            trail.append((p+offset+n*(lift*t+.004*sin(t*pi)),n))
        blade(trail,rng.uniform(.00032,.00085),rng.choice(['342831','201c26','302933']),weight,True)

# Stagger the layers above the ears, sweeping toward the nape.
for layer,count in enumerate([32,29,24]):
    for i in range(count):
        a=2*pi*(i+rng.random()*.76)/count
        sweep=.42*cos(a)+rng.uniform(-.36,.33)
        end=boundary(a+sweep)+rng.uniform(-.1,.16)-layer*.32
        start=max(.05,end-rng.uniform(.74,1.1))
        height=rng.uniform(.011,.023)+layer*.004
        tip=rng.uniform(.001,.018)
        track=[]
        for j in range(12):
            t=j/11
            az=a+sweep*t
            lat=mix(start,end,t)
            normal=(scalp(az,lat,1)-scalp(az,lat)).normalized()
            lift=-.009*(1-t)+height*sin(pi*t)**.85+tip*t*t
            track.append((scalp(az,lat,lift),normal))
        lock(track,rng.uniform(.013,.024),max(0,-sin(a))*.38)

# Long, lightly windblown crown locks run front to back with an uneven part.
for i in range(48):
    x=rng.uniform(-.87,.87)
    start=rng.uniform(-1.45,-.44)
    end=rng.uniform(.55,1.6)
    height=rng.uniform(.028,.048)*(1-.5*abs(x))
    drift=rng.uniform(-.32,.12)
    tip=rng.uniform(.006,.039)
    track=[]
    for j in range(15):
        t=j/14
        angle=mix(start,end,t)
        u=x+drift*t-.14*sin(pi*t)
        n=V((u,sqrt(max(.03,1-u*u))*cos(angle),sqrt(max(.03,1-u*u))*sin(angle))).normalized()
        p=V((.128*n.x,1.698+.143*n.y,-.034+.137*n.z))
        lift=-.008*(1-t)+height*sin(pi*t)**.85+tip*t*t
        track.append((p+n*lift+V((0,.015*t**4,.023*t**4)),n))
    lock(track,rng.uniform(.012,.025),rng.uniform(.18,.53))

# Art-directed wind accents, in the vertical plane of the profile.
# Leave small wedges of sky between the lifted ends at the crown and nape.
for k in range(33):
    a=-1.33+3.66*(k+rng.uniform(-.33,.33))/33
    x=rng.uniform(-.27,.51)
    sign=-1 if a<-.39 or k in (12,16) else 1
    sweep=sign*rng.uniform(.46,.94)
    reach=rng.uniform(.034,.056) if a<1.6 else rng.uniform(.023,.050)
    base=.037 if abs(a)<.92 else .021
    track=[]
    for j in range(15):
        t=j/14
        u=x+.19*sin(3*t+k)
        b=a-sweep*(1-t)
        n=V((u,cos(b),sin(b))).normalized()
        p=V((.128*n.x,1.698+.143*n.y,-.034+.137*n.z))
        d=base*sin(pi*t)**.8+reach*t**3+.013*sin(t*pi*1.5)**2
        flick=V((.006*sin(k),.022,.015*sign))*t**5
        track.append((p+n*d+flick,n))
    lock(track,rng.uniform(.013,.026),rng.uniform(.25,.66))
