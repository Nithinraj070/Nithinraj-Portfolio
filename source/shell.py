"""Tailored field shell and journal hands. Executed inside traveller.py."""

def sleeve_surface(side, x, upper, forearm):
    """One cloth surface with a soft transition between the arm bones."""
    finish('cloth')
    sections = [
        # y, centre x offset, centre z, x radius, z radius, shade, drape phase
        (1.487,-.035, .000,.014,.019,.82,0),
        (1.478,-.029, .000,.035,.040,.93,0),
        (1.460,-.021, .000,.058,.063,.98,0),
        (1.439,-.013, .000,.075,.079,1.02,0),
        (1.414,-.007, .000,.086,.087,1.02,0),
        (1.382, .003, .000,.091,.094,.96,0),
        (1.342, .008, .000,.087,.094,.99,0),
        (1.285, .007, .000,.082,.090,.99,0),
        (1.220, .002,-.004,.079,.084,.97,0),
        (1.174, .000,-.006,.079,.084,.96,0),
        (1.139, .001,-.006,.079,.086,.91,0),
        (1.112, .003,-.006,.077,.082,.95,0),
        (1.092, .004,-.007,.074,.078,.96,0),
        (1.072, .004,-.006,.076,.080,.92,0),
        (1.045, .005,-.006,.079,.082,.94,0),
        (1.013, .005,-.005,.076,.080,.99,0),
        (.972, .003,-.004,.072,.077,.99,0),
        (.943, .000,-.005,.075,.078,.95,0),
        (.917, .000,-.005,.068,.070,.91,0),
        (.882, .000,-.004,.068,.065,.98,0),
        (.860, .000,-.004,.058,.056,.92,0),
    ]
    # Tight diagonal valleys alternate with wider, softly rolled crests.
    sections=[tuple(mix(a,b,j/4) for a,b in zip(lo,hi))
              for lo,hi in zip(sections,sections[1:]) for j in range(4)]+[sections[-1]]
    count=40
    rows=[]
    for j,(y,dx,cz,rx,rz,shade,_) in enumerate(sections):
        row=[]
        for i in range(count):
            a=2*pi*i/count
            # Smooth diagonal cloth displacement; large corrugations gather at the elbow.
            shoulder=max(0,1-abs(y-1.41)/.09)
            elbow=max(0,1-abs(y-1.068)/.095)
            cuff=max(0,1-abs(y-.945)/.07)
            swirl=sin(3*a+11*(y-1.04))*elbow*.0045
            swirl+=sin(4*a-10*y)*cuff*.0028
            swirl+=sin(2*a+4*y)*shoulder*.002
            bow=sin(a+2.8*y)*(.0035*elbow+.002*shoulder)
            volume=.008*ease((1.46-y)/.09)*ease((y-.87)/.07)
            folds=0
            for level,slope,width,amount in [(1.37,-.033,.021,.009),(1.234,.043,.019,.013),
                    (1.181,-.038,.019,.015),(1.122,.026,.014,.014),(1.036,-.03,.014,.018),
                    (.981,.023,.016,.013),(.931,-.017,.013,.012),(.898,.009,.01,.01)]:
                phase=(y-level-slope*sin(a)-.008*cos(2*a+level*15))/width
                folds+=amount*(math.exp(-phase*phase)-.62*math.exp(-((phase+1.18)/.7)**2))
            swirl+=volume+folds*(.48+.27*cos(a+14*y))
            shade*=1+folds*6
            v=V((x+side*dx+(rx+swirl)*cos(a),y+bow,cz+(rz+swirl)*sin(a)))
            # Crossing the joint with shared vertex weights avoids an elbow gap.
            wt=ease((1.168-y)/.15)
            row.append(add(v,jacket,{upper:1-wt,forearm:wt},shade*(1+.037*cos(a-1.1))))
        rows.append(row)
    skin(rows)

def stitch(parent, points, hue='b9956a', radius=.00135):
    finish('cloth')
    for a,b in zip(points,points[1:]):
        direction_=V(b)-V(a)
        if direction_.length>.00001:
            cord(parent,hue,[V(a).lerp(V(b),.12),V(a).lerp(V(b),.88)],radius,5)

def badge(side, upper):
    """Appliqué with a golden sunrise, snow crest, and sewn edge."""
    x=side*.317
    yc=1.294
    zc=-.008
    ry=.039
    rz=.034
    # Short oval shield on the outside of the upper sleeve.
    finish('cloth')
    c=add((x+side*.004,yc,zc),'17304c',upper)
    outer=[];inner=[]
    for i in range(32):
        a=2*pi*i/32
        yy=yc+ry*cos(a)
        zz=zc+rz*sin(a)
        outer.append(add((x+side*.002,yy,zz),'c69555',upper))
        inner.append(add((x+side*.006,yc+ry*.87*cos(a),zc+rz*.87*sin(a)),'10263e',upper))
    for i in range(32):
        j=(i+1)%32
        faces.append((outer[i],outer[j],inner[j],inner[i]))
        faces.append((c,inner[i],inner[j]))
    # Embroidered outline: intermittent threads read as individual needle passes.
    for i in range(0,32,2):
        a=2*pi*i/32
        b=2*pi*(i+1.35)/32
        cord(upper,'e6b967',[(x+side*.008,yc+ry*.94*cos(a),zc+rz*.94*sin(a)),
                                  (x+side*.008,yc+ry*.94*cos(b),zc+rz*.94*sin(b))],.0014,5)
    # Sun rays, sunset disc and two mountain ridges, all on the appliqué plane.
    finish('brass')
    egg(upper,'e5ad4e',(x+side*.010,yc+.010,zc+.012),(.0015,.009,.009),12,6)
    for theta in range(0,180,30):
        a=theta*pi/180
        p=(x+side*.012,yc+.010+.012*cos(a),zc+.012+.012*sin(a))
        q=(x+side*.012,yc+.010+.016*cos(a),zc+.012+.016*sin(a))
        cord(upper,'f2c771',[p,q],.0015,5)
    finish('cloth')
    ridge=[(x+side*.013,yc-.014,zc-.027),
           (x+side*.013,yc+.009,zc-.010),
           (x+side*.013,yc-.004,zc-.002),
           (x+side*.013,yc+.018,zc+.014),
           (x+side*.013,yc-.013,zc+.028)]
    cord(upper,'f0dbaf',ridge,.0033,6)
    cord(upper,'90b3c1',[(x+side*.014,yc-.018,zc-.027),
                          (x+side*.014,yc-.010,zc-.012),
                          (x+side*.014,yc-.018,zc+.006),
                          (x+side*.014,yc-.012,zc+.027)],.0018,5)
    for dz in [-.013,.003,.018]:
        stitch(upper,[(x+side*.014,yc-.023,zc+dz),(x+side*.014,yc-.023,zc+dz+.005)],'c4a56f')

finish('cloth')
rings(body,jacket,[
    (0,.89,0,.166,.129),
    (0,.93,.002,.185,.139),
    (0,.965,.002,.188,.139),
    (0,1.02,0,.183,.131),
    (0,1.17,-.005,.177,.128),
    (0,1.29,-.006,.193,.132),
    (0,1.36,-.004,.220,.124),
    (0,1.415,-.002,.235,.116),
    (0,1.454,0,.205,.102),
    (0,1.487,0,.140,.088),
    (0,1.516,0,.084,.078)],32,.84,.009)
# Narrow, turned hem with a double seam and a gently rounded collar stand.
rings(body,navy,[(0,.881,.001,.167,.120),(0,.902,.002,.181,.136),
                 (0,.923,.002,.184,.139)],24,.83,.002)
ring(body,piping,(0,.92,0),.183,.137,.002)
finish('cloth')
cord(body,'ba9057',[(0,.923,-.141),(0,1.16,-.134),(0,1.36,-.132),
                    (0,1.465,-.104)],.0038,7)
cord(body,navy,[(-.006,.932,-.141),(-.006,1.17,-.136),(-.006,1.374,-.131)],.002,5)
finish('skin')
for s in (-1,1):
    name='L' if s<0 else 'R'
    x=s*.212
    upper=joint('UpperArm'+name,(x,1.394,-.004),body)
    forearm=joint('Forearm'+name,(x,1.093,-.004),upper)
    palm=joint('Hand'+name,(x,.823,-.004),forearm)
    sleeve_surface(s,x,upper,forearm)
    # A restrained shoulder welt follows the real sleeve-head curvature.
    cord(upper,piping,[(x-s*.027,1.459,.044),(x+s*.031,1.447,.065),
                       (x+s*.074,1.410,.052),(x+s*.085,1.379,.021)],.0024,7)
    stitch(upper,[(x+s*.073,1.413,.049),(x+s*.082,1.397,.040),
                  (x+s*.087,1.382,.028)],'7790a1',.00115)
    # Long side seam and a subtle articulated elbow panel.
    cord(upper,'2a4c72',[(x+s*.075,1.365,-.023),(x+s*.079,1.286,-.026),
                           (x+s*.073,1.220,-.029),(x+s*.070,1.163,-.034)],.0025,6)
    cord(forearm,'2a4c72',[(x+s*.073,1.075,-.031),(x+s*.073,1.009,-.030),
                             (x+s*.068,.955,-.028)],.0025,6)
    for h in (1.047,1.068):
        cord(forearm,'29446a',[(x+s*.035,h+.011,-.068),(x+s*.066,h,-.048),
                               (x+s*.072,h-.009,-.012)],.0024,6)
    # The cuff folds back as a rounded knitted band, with recessed ribs.
    finish('cloth')
    rings(forearm,navy,[(x,.841,-.004,.049,.048),(x,.855,-.004,.061,.057),
                        (x,.872,-.004,.064,.061),(x,.888,-.004,.062,.059)],24,.91,.001)
    for i in range(20):
        a=2*pi*i/20
        ca=cos(a);sa=sin(a)
        cord(forearm,'304e69',[(x+.062*ca,.856,-.004+.059*sa),
                                 (x+.064*ca,.873,-.004+.061*sa)],.0017,5)
    ring(forearm,'708698',(x,.884,-.004),.063,.060,.0013)
    badge(s,upper)
    # Palm is wider at the knuckles; curved fingers close around the journal edge.
    finish('skin')
    egg(palm,skinTone,(x,.790,-.010),(.042,.059,.029),24,15)
    egg(palm,'b66f49',(x,.759,-.014),(.038,.019,.027),14,7)
    for finger in range(4):
        off=(finger-1.5)*.019
        dx=x+off
        length=.043-.005*abs(finger-1.5)
        tipy=.758-length+(.009 if finger==3 else 0)
        pts=[(dx,.760,-.016),(dx+off*.07,.746,-.030),
             (dx+off*.11,tipy,-.034),(dx+off*.13,tipy-.002,-.019)]
        cord(palm,skinTone,pts,[.0108,.0115,.0095,.006],9)
        egg(palm,'d18a5d',pts[-1],(.008,.008,.006),12,7)
        # A pair of small knuckle creases, short enough to avoid cartoon outlines.
        cord(palm,'aa6547',[(dx-.004,.741,-.039),(dx+.004,.741,-.039)],.0009,5)
    # Thumb folds under the book's outside edge, away from the page artwork.
    thumb=[(x+s*.030,.798,-.010),(x+s*.051,.776,-.029),
           (x+s*.052,.750,-.048),(x+s*.030,.735,-.055)]
    cord(palm,skinTone,thumb,[.016,.015,.0125,.007],10)
    egg(palm,'d18a5d',thumb[-1],(.006,.006,.005),9,5)
    # Nail bed on the thumb and an inset fold at its base.
    egg(palm,'edaa80',(x+s*.039,.741,-.060),(.008,.011,.002),12,6,quat(0,0,-s*.49))
    cord(palm,'995031',[(x+s*.028,.787,-.038),(x+s*.034,.779,-.04),(x+s*.036,.768,-.043)],[.0003,.0011,.0003],6)
