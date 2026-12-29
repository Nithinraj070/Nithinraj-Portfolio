"""Handcrafted traveller's pack; executed inside traveller.py's scene namespace.

The leather face is positive Z. All pieces share the Satchel bone except the
two load bearing shoulder straps, which follow the torso on Spine.
"""
pack = joint('Satchel', (0, 1.422, .1), body)

def _outline(x0, x1, y0, y1, radius, steps=16):
    """Clockwise rounded rectangle in the character's X/Y design plane."""
    pts = []
    for cx, cy, a0 in ((x1-radius,y1-radius,0),
                       (x0+radius,y1-radius,90),
                       (x0+radius,y0+radius,180),
                       (x1-radius,y0+radius,270)):
        for j in range(steps):
            a = (a0 + 90*j/(steps-1))*pi/180
            pts.append((cx+radius*cos(a), cy+radius*sin(a)))
    # Give long edges vertices so the packed leather can bow and taper.
    outline=[]
    for start,end in zip(pts,pts[1:]+pts[:1]):
        n=max(1,math.ceil(math.dist(start,end)/.024))
        outline.extend((mix(start[0],end[0],j/n),mix(start[1],end[1],j/n)) for j in range(n))
    return outline

def _loop(b, hue, xy, z, center_y=1.205, light=1):
    return [add((x, center_y+(y-center_y), z), hue, b,
                light*(.985+.02*sin(i*1.83))) for i,(x,y) in enumerate(xy)]

def _bridge(a, b):
    for i in range(len(a)):
        k = (i+1)%len(a)
        faces.append((a[i], b[i], b[k], a[k]))

def _shell(b, hue, x0, x1, y0, y1, radius, layers):
    """Softly rolled gusset; layers are (z, x scale, y scale, shade)."""
    base = _outline(x0,x1,y0,y1,radius,12)
    cx=(x0+x1)/2; cy=(y0+y1)/2
    previous = None
    for z,sx,sy,light in layers:
        pts=[(cx+(x-cx)*sx,cy+(y-cy)*sy) for x,y in base]
        row=_loop(b,hue,pts,z,light=light)
        if previous: _bridge(previous,row)
        else: faces.append(tuple(reversed(row)))
        previous=row
    faces.append(tuple(previous))

def _ribbon(b, hue, path, widths, normal=(0,0,1), across=8):
    """A thin band with an actual rounded, subtly cambered cross section."""
    back=[]; front=[]
    for j,p in enumerate(path):
        tangent=(V(path[min(j+1,len(path)-1)])-V(path[max(j-1,0)])).normalized()
        side=tangent.cross(V(normal)).normalized()
        if side.length < .2: side=V((1,0,0))
        w=widths[j] if isinstance(widths,list) else widths
        for surface,rows in ((-.0026,back),(.0032,front)):
            row=[]
            for k in range(across+1):
                u=2*k/across-1
                q=V(p)+side*(u*w*.5)+V(normal)*(surface+.0017*(1-u*u))
                row.append(add(q,hue,b,1-.055*abs(u)))
            rows.append(row)
    for rows in (back,front):
        for lo,hi in zip(rows,rows[1:]):
            for k in range(across): faces.append((lo[k],lo[k+1],hi[k+1],hi[k]))
    for k in range(across):
        faces.append((back[0][k+1],back[0][k],front[0][k],front[0][k+1]))
        faces.append((back[-1][k],back[-1][k+1],front[-1][k+1],front[-1][k]))
    for j in range(len(path)-1):
        for k in (0,across): faces.append((back[j][k],back[j+1][k],front[j+1][k],front[j][k]))

def _flap_z(x,y):
    u=abs(x)/.175
    return .342 + .010*(1-u*u) + .009*(1-abs(y-1.344)/.103)

def _flap_grid():
    nx=26; ny=16
    surfaces=[]
    for depth,hue in ((-.010,'563522'),(0,'794b2e')):
        rows=[]
        for j in range(ny+1):
            t=j/ny
            row=[]
            for i in range(nx+1):
                u=2*i/nx-1
                x=.177*u*(.995-.017*(1-t))
                lower=1.243+.023*abs(u)**3
                y=1.444*(1-t)+lower*t
                z=_flap_z(x,y)+depth
                # Rolled corners and natural, shallow grain in the silhouette.
                x*=1-.015*(abs(u)**10)*(t**10)
                row.append(add((x,y,z),hue,pack,
                               .94+.043*(1-t)+.012*sin(2*pi*i/nx)))
            rows.append(row)
        for a,b in zip(rows,rows[1:]):
            for k in range(nx): faces.append((a[k],a[k+1],b[k+1],b[k]))
        surfaces.append(rows)
    rear,front=surfaces
    for i in range(nx):
        faces.append((rear[0][i],rear[0][i+1],front[0][i+1],front[0][i]))
        faces.append((rear[-1][i+1],rear[-1][i],front[-1][i],front[-1][i+1]))
    for j in range(ny):
        for k in (0,nx): faces.append((rear[j][k],rear[j+1][k],front[j+1][k],front[j][k]))

# Main panel, made of closely spaced, rounded leather and narrow piping.
finish('leather')
_shell(pack,'5b3825',-.183,.183,.974,1.432,.071,
       [(.095,.87,.91,.73),(.101,.95,.96,.8),(.111,1,1,.85),
        (.132,1.016,1.014,.93),(.16,1.022,1.017,.99),
        (.217,1.025,1.014,1.02),(.261,1.022,1.01,1),
        (.279,1.008,1.005,.98),(.292,.989,.991,.94),
        (.301,.954,.966,.92),(.307,.88,.91,.9),(.31,.72,.77,.85)])
_shell(pack,'71472e',-.174,.174,.986,1.427,.066,
       [(.306,.99,.99,.8),(.31,1,1,.95),(.316,.994,.995,1.02),
        (.323,.965,.96,.98),(.327,.87,.88,.94)])
finish('leather')
edge=_outline(-.174,.174,.986,1.427,.066,24)
cord(pack,'ad7540',[(x,y,.318) for x,y in edge+[edge[0]]],.0047,8)
cord(pack,'38251d',[(x,y,.304) for x,y in edge+[edge[0]]],.0063,8)

# Rounded front cargo pocket, its opening tucked under a separate welt.
finish('leather')
_shell(pack,'663e29',-.133,.133,1.018,1.181,.037,
       [(.308,.92,.91,.8),(.318,1,1,.94),(.332,1.025,1.03,1),
        (.351,1.02,1.02,1.06),(.359,.98,.98,1.03),
        (.365,.93,.93,.99),(.369,.84,.83,.94)])
_shell(pack,'855434',-.136,.136,1.146,1.196,.025,
       [(.342,.93,.87,.81),(.352,1,1,.97),(.365,1.02,1.02,1.04),
        (.372,.99,.95,.99),(.376,.88,.83,.91)])
finish('leather')
pocket_edge=_outline(-.13,.13,1.023,1.183,.034,16)
cord(pack,'b88149',[(x,y,.367) for x,y in pocket_edge+[pocket_edge[0]]],.0028,7)
cord(pack,'3f281e',[(-.108,1.149,.377),(-.08,1.154,.378),(0,1.155,.38),
                     (.08,1.154,.378),(.108,1.149,.377)],.003,7)

# The upper lid is one supple sheet: a low rolled edge follows its true curve.
finish('leather')
_flap_grid()
# The gusset returns over the top and supports the rolled edge in profile.
_shell(pack,'613822',-.176,.176,1.243,1.444,.028,[(.21,.90,.79,.75),(.264,.965,.935,.9),(.295,.986,.976,.95),(.323,.995,.988,1.),(.341,.97,.97,.95),(.348,.92,.92,.9)])
finish('leather')
flap_bottom=[(-.174+.348*i/48,1.243+.023*abs(2*i/48-1)**3,
              _flap_z(-.174+.348*i/48,1.243+.023*abs(2*i/48-1)**3)+.001)
             for i in range(49)]
cord(pack,'bd8950',flap_bottom,.0044,8)
for s in (-1,1):
    edgepts=[]
    for j in range(25):
        t=j/24; x=s*.174*(.995-.017*(1-t)); y=1.444*(1-t)+(1.266)*t
        edgepts.append((x,y,_flap_z(x,y)+.001))
    cord(pack,'a9713e',edgepts,.0033,7)
cord(pack,'3e271d',[(-.163,1.437,.335),(-.085,1.447,.347),
                     (0,1.45,.353),(.085,1.447,.347),(.163,1.437,.335)],.004,7)

# Two continuous leather closures; their curved lower ends sit on the pocket.
for s in (-1,1):
    path=[]
    for j in range(33):
        t=j/32; y=1.423-.32*t
        x=s*(.103+.005*sin(pi*t))
        z=(_flap_z(x,y)+.008 if y>1.255 else .37+.012*(y-1.1)/.155)
        path.append((x,y,z))
    finish('leather')
    _ribbon(pack,'482b20',path,.030,across=4)
    finish('leather')
    cord(pack,'ad7540',[(x-s*.010,y,z+.004) for x,y,z in path[2:30]],.0018,6)
    cord(pack,'ad7540',[(x+s*.010,y,z+.004) for x,y,z in path[2:30]],.0018,6)
    # Inset buckle frame and keeper: close to the leather, with a dark hollow.
    finish('brass')
    bx=s*.107; by=1.202; bz=.383
    frame=_outline(bx-.024,bx+.024,by-.027,by+.027,.008,7)
    cord(pack,'bd8646',[(x,y,bz) for x,y in frame+[frame[0]]],.0035,9)
    cord(pack,'e3ae65',[(bx,by,bz+.002),(bx,by-.013,bz+.002)],.0024,7)
    for gy in (1.15,1.177,1.225):
        egg(pack,'b77d3d',(bx,gy,.385),(.0038,.0038,.0018),10,5)
    finish('leather')
    block(pack,'4e2a1b',(bx,by,.353),(.023,.041,.024))
    block(pack,'8f532f',(bx,by+.006,.378),(.024,.007,.006))
    cord(pack,'3a251d',[(bx-.017,1.139,.385),(bx,1.132,.391),
                        (bx+.017,1.139,.385)],.003,7)

# Discreet front pocket stud and a shallow, embossed eight-point compass.
finish('brass')
egg(pack,'d3a05b',(0,1.161,.379),(.011,.011,.0025),16,6)
egg(pack,'714526',(0,1.161,.382),(.0035,.0035,.001),12,5)
cx=0; cy=1.35; cz=_flap_z(cx,cy)+.0016
cord(pack,'c39755',[(.031*cos(2*pi*i/64),cy+.031*sin(2*pi*i/64),cz)
                    for i in range(65)],.0015,7)
cord(pack,'aa7538',[(.037*cos(2*pi*i/64),cy+.037*sin(2*pi*i/64),cz)
                    for i in range(65)],.0009,6)
for i in range(8):
    a=2*pi*i/8
    reach=.028 if i%2==0 else .019
    half=.005 if i%2==0 else .0036
    axis=V((cos(a),sin(a),0)); cross=V((-sin(a),cos(a),0))
    core=V((cx,cy,cz+.0015))
    p0=core+axis*.004+cross*half
    p1=core+axis*reach
    p2=core+axis*.004-cross*half
    tip=add(p1,'e1b46e',pack)
    left=add(p0,'d29d54',pack)
    right=add(p2,'95672e',pack)
    faces.append((left,tip,right))
egg(pack,'e0ad64',(cx,cy,cz+.001),(.0045,.0045,.0018),12,5)
egg(pack,'714526',(cx,cy,cz+.003),(.0017,.0017,.0007),10,4)

# Seamless, padded shoulder straps trace the existing torso and remain on Spine.
for s in (-1,1):
    finish('leather')
    path=[(.128,1.395,.17),(.135,1.435,.128),(.14,1.458,.088),(.146,1.473,.048),(.15,1.481,.002),(.154,1.47,-.052),(.153,1.438,-.098),(.15,1.395,-.126),(.155,1.295,-.133),(.17,1.166,-.095),(.176,1.09,-.032),(.175,1.06,.07),(.158,1.068,.156)]
    rows=[]
    for i,(x,y,z) in enumerate(path):
        tang=(V(path[min(i+1,len(path)-1)])-V(path[max(i-1,0)])).normalized()
        across=V((0,-tang.z,tang.y)).normalized()
        rows.append([add((s*(x+.026*signed(cos(a),.6)),y+.011*across.y*signed(sin(a),.6),z+.011*across.z*signed(sin(a),.6)),'5a3321',body) for a in [j*pi/8 for j in range(16)]])
    skin(rows)
    for k in (-1,1):
        cord(body,'ba8453',[(s*(x+k*.019),y+.010*sin(j*.27),z+.010*cos(j*.27)) for j,(x,y,z) in enumerate(path[:8])],.0016)
# Slim top grab handle is rooted at both leather anchors.
finish('leather')
handle=[]
for i in range(25):
    t=i/24
    handle.append((-.064+.128*t,1.413+.058*sin(pi*t),.183+.013*sin(pi*t)))
cord(pack,'3e281e',handle,[.012+.003*sin(pi*i/24) for i in range(25)],9)
finish('brass')
for s in (-1,1):
    egg(pack,'bd8b4f',(s*.063,1.415,.186),(.009,.009,.004),12,5)

# Rounded side pocket and a vertical gusset seam break up the silhouette.
for s in (-1,1):
    finish('leather')
    x=s*.18
    rings(pack,'6a3922',[(x,1.014,.204,.018,.038),(x,1.022,.204,.033,.055),(x,1.04,.204,.039,.061),(x,1.14,.204,.042,.065),(x,1.175,.204,.036,.061)],18,.61)
    rings(pack,'8e5834',[(x,1.135,.204,.042,.064),(x,1.141,.204,.046,.067),(x,1.178,.204,.044,.066),(x,1.184,.204,.029,.057)],18,.62)
    cord(pack,'a4673a',[(s*.171,1.407,.205),(s*.188,1.364,.205),(s*.19,1.27,.205),(s*.19,1.172,.205)],.003)
    block(pack,'40261b',(s*.225,1.141,.204),(.003,.035,.015))
    finish('brass')
    egg(pack,'db9750',(s*.229,1.137,.204),(.003,.008,.008),12,6)

# Raised side gussets, roll-top binding and cinch straps over the curved body.
for side in (-1,1):
    finish('leather')
    for z in (.14,.265):
        path=[(side*x,y,z) for x,y in [(.16,1.032),(.182,1.075),(.19,1.185),(.192,1.265),(.188,1.35),(.172,1.394),(.14,1.422)]]
        cord(pack,'97613e',path,.004,8)
    path=[(side*x,y,z) for x,y,z in [(.16,1.30,.099),(.184,1.292,.13),(.193,1.28,.17),(.194,1.275,.21),(.192,1.274,.26),(.182,1.28,.29),(.162,1.287,.314)]]
    _ribbon(pack,'45261c',path,.036,(side,0,0))
    finish('brass')
    cord(pack,'d09a51',[(side*.2,y,z) for y,z in [(1.253,.19),(1.296,.19),(1.296,.224),(1.253,.224),(1.253,.19)]],.0032,7)
    cord(pack,'e0af62',[(side*.202,1.274,.19),(side*.202,1.274,.213)],.0026,6)
# Curve the packed silhouette and roll its corners, including the hardware.
# Keep the identical mapping for the GPU-instanced seam in materials.js.
for idx,binding in enumerate(groups):
    if pack not in binding:continue
    x,nz,y=verts[idx]
    v=(y-1.192)/.246
    u=x/.19
    soft=ease((.335+nz)/.07)
    u2=min(1,u*u)
    v2=min(1,v*v)
    puff=soft*(.055*(1-v2)-.07*v2+.015*sin(y*48))
    y+=soft*(.019*(1-u2)*v-.019*u2*v**3)
    verts[idx]=(x*(1.035+puff-.145*v*v-.058*v),nz+.026*v*v+.017*u*u,y-.027*u*u*v)
