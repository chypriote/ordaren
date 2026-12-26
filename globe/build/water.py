import numpy as np, numba as nb, math, heapq
NB=((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1))
@nb.njit
def flood(h,seed):
    H,W=h.shape;N=H*W;f=h.copy().ravel().astype(np.float32);par=np.full(N,-1,np.int32);done=np.zeros(N,np.bool_);order=np.empty(N,np.int32);k=0
    q=[(np.float32(0),np.int32(0))];q.pop()
    s=seed.ravel()
    for i in range(N):
        if s[i]: done[i]=True;heapq.heappush(q,(f[i],np.int32(i)))
    while q:
        v,i=heapq.heappop(q);order[k]=i;k+=1;y=i//W;x=i-y*W
        for a,b in NB:
            yy=y+a
            if yy<0 or yy>=H: continue
            j=yy*W+(x+b)%W
            if done[j]: continue
            done[j]=True;par[j]=i
            if f[j]<=v: f[j]=v+np.float32(.01+.25*np.random.random())
            heapq.heappush(q,(f[j],np.int32(j)))
    return f,par,order[:k]
@nb.njit
def receivers(f,par,H,W,cl,cell):
    N=H*W;rec=par.copy();dist=np.full(N,cell,np.float32)
    for i in range(N):
        if par[i]<0: continue
        y=i//W;x=i-y*W;best=0.;dx=max(.12,cl[y])
        for a,b in NB:
            yy=y+a
            if yy<0 or yy>=H: continue
            j=yy*W+(x+b)%W;d=math.hypot(a,b*dx)*cell;s=(f[i]-f[j])/d
            if s>best: best=s;rec[i]=j;dist[i]=d
        if best==0.:
            j=par[i];dist[i]=cell
    return rec,dist
@nb.njit
def accumulate(rec,order,rain):
    A=rain.copy()
    for k in range(order.size-1,-1,-1):
        i=order[k];r=rec[i]
        if r>=0: A[r]+=A[i]
    return A
@nb.njit
def carve(h,f,rec,dist,order,A,K,m,floor):
    for k in range(order.size):
        i=order[k];r=rec[i]
        if r<0: continue
        F=K[i]*A[i]**m/dist[i]
        v=(h[i]+F*h[r])/(1+F)
        if v<h[i]: h[i]=max(v,floor[i])
@nb.njit
def labels(rec,order,lab):
    for k in range(order.size):
        i=order[k];r=rec[i]
        if r>=0: lab[i]=lab[r]
@nb.njit
def path(cost,s,ends,cl):
    H,W=cost.shape;N=H*W;D=np.full(N,1e18);P=np.full(N,-1,np.int32);D[s]=0.;q=[(0.,np.int64(s))]
    while q:
        d,i=heapq.heappop(q)
        if d>D[i]: continue
        if ends[i]: 
            o=[i]
            while P[i]>=0: i=P[i];o.append(np.int64(i))
            return o,D
        y=i//W;x=i-y*W;c=max(.05,cl[y])
        for a,b in NB:
            yy=y+a
            if yy<0 or yy>=H: continue
            j=yy*W+(x+b)%W;e=d+math.hypot(a,b*c)*(cost.flat[i]+cost.flat[j])*.5
            if e<D[j]: D[j]=e;P[j]=i;heapq.heappush(q,(e,np.int64(j)))
    return [np.int64(-1)],D
