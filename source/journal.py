"""Hinged travel sketchbook with brass corner guards and a curling leaf."""
spine=V((0,1.34,-.432))
book=joint('Journal',spine,body)
page=joint('Cover',spine,book)
leaf=joint('Leaf',spine,book)
lip=joint('PaperEdge',spine+V((.094,0,0)),leaf)
for s,b in [(-1,page),(1,book)]:
    finish('leather')
    block(b,'633420',(s*.099,1.326,-.432),(.103,.005,.135),.04)
    finish('brass')
    for z in [-.551,-.313]:
        block(b,'e6b364',(s*.192,1.326,z),(.011,.0055,.011))
    finish('paper')
    for j in range(5):
        block(b,['d4aa65','f4d08d','f6dfb4','e7bd79','fff1c7'][j],(s*.098,1.332+j*.004,-.432),(.098-.00032*j,.002,.128-.00037*j),.012)
    finish('scarf')
    block(b,red,(s*.052,1.349,-.307),(.006,.001,.041))
finish('leather')
cord(book,'67321f',[(0,1.324,-.566),(0,1.324,-.295)],.01,12)
# Three independent spreads. Texture coordinates remain locked to the page as
# the leaf crosses the binding; the back of the leaf has its own illustration.
for s,b,kind in [(-1,page,'chart'),(1,book,'notes'),(1,leaf,'verso')]:
    finish(kind)
    rows=[]
    for j in range(5):
        row=[]
        for i in range(23):
            u=i/22;v=j/4
            x=.002+.192*u
            weight=ease((x-.054)/.08)
            group=b if b!=leaf else {leaf:1-weight,lip:weight}
            y=.0104+.0049*sin(pi*u**.73)+.0016*(v-.5)**2
            if b==leaf:y+=.0015
            idx=add(spine+V((s*x,y,(v-.5)*.251)),'fff2cc',group)
            uv_custom[idx]=(u if s==1 else 1-u,1-v)
            row.append(idx)
        rows.append(row)
    for a,b2 in zip(rows,rows[1:]):
        for i in range(len(a)-1):faces.append((a[i],a[i+1],b2[i+1],b2[i]))
finish('brass')
cord(book,'c89849',[(.15,1.356,-.562),(.153,1.357,-.519),(.159,1.357,-.517),(.162,1.357,-.533),(.161,1.357,-.559)],.0014,6)
