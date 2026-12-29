"""Draped red wool with rolled hems over a shaped collar."""
finish('scarf')
# Each turn folds over the one below it, with the seam hidden in the knot.
for k in range(3):
    rows=[]
    for j in range(20):
        phi=j*2*pi/20
        row=[]
        for i in range(48):
            a=i*pi/24
            fold=.004*cos(5*a+.83*k)+.003*cos(3*a+phi)
            r=.143+.022*cos(phi)+fold+.004*sin(3*a)-k*.005
            y=1.448+.045*k+.040*sin(phi)+.027*cos(a+.98*k)+.009*sin(3*a+k)-.053*max(0,-sin(a-.42))**2+.008*sin(2*a-phi)
            idx=add((r*cos(a),y,.96*r*sin(a)-.013),['88100d','b42310','cf3114'][k],body,.82+.16*cos(phi)+.08*sin(3*a))
            row.append(idx)
        rows.append(row)
    skin(rows+[rows[0]],False)
egg(body,'b82416',(-.09,1.511,.096),(.069,.052,.046),20,10,quat(-.4,.25,-.3))
for k in range(2):
    prev=body
    count=15;length=[2.20,1.51][k]
    pts=[]
    for i in range(count+1):
        u=i/count
        pts.append(V((-.095-u*length,1.519+u*(.081 if not k else -.239),.108+.146*u+k*.024)))
        prev=joint(('Silk' if not k else 'Tail')+str(i).zfill(2),pts[-1],prev)
    strips=[]
    for j in range(count*5+1):
        f=j/5;u=f/count;idx=min(count-1,int(f));w=f-idx
        name='Silk' if not k else 'Tail'
        wt={name+str(idx).zfill(2):1-w,name+str(idx+1).zfill(2):w}
        c=pts[idx].lerp(pts[idx+1],w);strip=[]
        for v,h in [(-1,'d22c19'),(-.963,'88131a'),(-.916,'ee7d3d'),(-.883,'b91f16'),(-.68,'db2a17'),(-.36,'bd2117'),(-.11,'d32b15'),(.31,'cf2716'),(.64,'ba1911'),(.882,'d82913'),(.92,'f99445'),(.958,'961515'),(1,'db301d')]:
            width=(.086-.029*u)*(.96+.10*sin(u*11+k))*(1-.20*u**10)*(.56+.44*ease(u*9))
            cut=(.088*(1-abs(v))+.011*sin(v*8))*u**24
            twist=.69*sin(u*7+1.8*k)+.42*u
            drape=V((cut,v*width,.022*cos(v*4+u*8)+.01*sin(v*2.6-u*17)+.004*abs(v)**7))
            vertex=add(c+quat(twist,0,0)@drape,h,wt,.86+.14*cos(v*5+u*14))
            uv_custom[vertex]=(u*length*7,v*.47)
            strip.append(vertex)
        strips.append(strip)
    for a,b in zip(strips,strips[1:]):
        for v in range(len(a)-1):faces.append((a[v],b[v],b[v+1],a[v+1]))
