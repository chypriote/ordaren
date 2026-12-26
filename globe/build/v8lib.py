import numpy as np
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
H,W=2048,4096
def cells(p):
    o=[]
    for a,b in zip(p,p[1:]):
        dx=(b[0]-a[0]+540)%360-180;n=max(2,int(np.hypot(dx,b[1]-a[1])*W/360*2.5))
        for t in np.linspace(0,1,n,endpoint=False): o.append((min(H-1,int((90-(a[1]+(b[1]-a[1])*t))*H/180)),int((a[0]+dx*t+180)*W/360)%W))
    return [c for i,c in enumerate(o) if i==0 or c!=o[i-1]]
def disp(lo,la):
    lo=np.asarray(lo,float);la=np.asarray(la,float);k=(6-la)*55.56;c=np.maximum(np.cos(np.radians(la)),.2)
    fk=(115*np.sin(2*np.pi*(k+300)/2300)+45*np.sin(2*np.pi*(k-100)/900))*(1-ss(34,42,la))*ss(-54,-42,la)
    u=((lo-62.3+540)%360-180)*c*55.56;g=np.where(u<0,np.clip(1+(u+150)/900,0,1),np.clip(1-(u-600)/900,0,1));g=g*g*(3-2*g)
    e=(62*np.sin(la*2.9+1)+48*np.sin(la*6.7+.4)+26*np.sin(la*14.3))*np.exp(-((la-44.6)/3.6)**4)*np.exp(-(((lo+150.3)*c*55.56)/330)**4)  # the ravines end one by one
    return (fk*g+e)/(55.56*c)
def fwd(lo,la): return ((np.asarray(lo,float)+disp(lo,la)+540)%360-180)
