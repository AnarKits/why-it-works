// The fast half of treeplan.py. Given what each passive is worth right now, it finds the best connected set for the points.
// Once it is settled by which path each passive is reached, the best set for the points can be worked out exactly (a table over
// the passives in walking order). So: settle the paths at random, near and well-paid ones more often, always keeping the paths of
// the best set so far; work out the best set exactly; repeat. The answer never gets worse from one round to the next.
// It knows nothing about damage: Path of Building checks what it finds.
// build: g++ -O3 -shared -fPIC -o libtreesearch.so treesearch.cpp
#include <vector>
#include <random>
#include <cmath>
#include <queue>
#include <cstring>
using namespace std;
extern "C" double search(int n,const int*off,const int*adj,const unsigned char*first,const double*w,const unsigned char*freeNode,
  int points,const unsigned char*start,int rounds,unsigned seed,unsigned char*out){
  // freeNode: may be taken without a path (a jewel's ring); such a passive leads nowhere. start: a set to begin from.
  mt19937 r(seed); uniform_real_distribution<double> U(0,1);
  vector<unsigned char> best(start,start+n); double bv=-1e18; int P=points,W=P+1;
  double top=1e-12; for(int i=0;i<n;i++) top=max(top,w[i]);
  vector<int> par(n),ord,size(n),head(n+1),nxt(n); vector<double> dist(n),f((size_t)(n+1)*W); vector<unsigned char> done(n);
  typedef pair<double,int> E;
  for(int t=0;t<rounds;t++){
    double noise=t%4==0?0:0.3+0.9*U(r),pay=3*U(r); fill(done.begin(),done.end(),0); fill(dist.begin(),dist.end(),1e18); fill(par.begin(),par.end(),-2);
    auto cost=[&](int i){ double c=1/(1+pay*max(0.0,w[i])/top*4); if(noise>0) c*=exp(noise*(2*U(r)-1)*1.5); return c; };
    // the paths of the best set stay as they are: it is walked first, at no cost
    priority_queue<E,vector<E>,greater<E>> q; auto push=[&](int i,int from,double d){ if(!done[i]&&d<dist[i]){dist[i]=d;par[i]=from;q.push({d,i});} };
    for(int i=0;i<n;i++) if(freeNode[i]){par[i]=-1;done[i]=2;} // reached by the jewel
    for(int i=0;i<n;i++) if(first[i]&&!done[i]) push(i,-1,best[i]?1e-6*U(r):cost(i));
    ord.clear(); vector<int> grown; while(!q.empty()){ auto [d,i]=q.top(); q.pop(); if(done[i]) continue; done[i]=1; grown.push_back(i);
      for(int e=off[i];e<off[i+1];e++){int j=adj[e]; if(!done[j]) push(j,i,d+(best[j]&&best[i]?1e-6*(1+U(r)):cost(j)));} }
    // walking order: a passive, then everything reached through it
    fill(head.begin(),head.end(),-1); for(int k=(int)grown.size()-1;k>=0;k--){int i=grown[k],p=par[i]<0?n:par[i]; nxt[i]=head[p]; head[p]=i;} for(int i=0;i<n;i++) if(done[i]==2){nxt[i]=head[n];head[n]=i;}
    vector<int> st; for(int i=head[n];i>=0;i=nxt[i]) st.push_back(i); while(!st.empty()){int i=st.back();st.pop_back();ord.push_back(i); if(done[i]!=2) for(int c=head[i];c>=0;c=nxt[c]) st.push_back(c);}
    int m=ord.size(); for(int k=m-1;k>=0;k--) size[ord[k]]=1; for(int k=m-1;k>=0;k--) if(par[ord[k]]>=0) size[par[ord[k]]]+=size[ord[k]];
    // f[k][p]: the best from place k on with p points: take this passive and go on, or skip it and all behind it
    for(int p=0;p<W;p++) f[(size_t)m*W+p]=0;
    for(int k=m-1;k>=0;k--){ int i=ord[k]; double*a=&f[(size_t)k*W],*b=&f[(size_t)(k+1)*W],*c=&f[(size_t)(k+size[i])*W]; a[0]=0; double wi=w[i]; for(int p=1;p<W;p++){ double x=b[p-1]+wi; a[p]=x>c[p]?x:c[p]; } }
    double v=f[P]; if(v>=bv-1e-12){ bv=v; fill(best.begin(),best.end(),0); int k=0,p=P; while(k<m&&p>0){ int i=ord[k]; double b=f[(size_t)(k+1)*W+p-1]+w[i],c=f[(size_t)(k+size[i])*W+p]; if(b>c+1e-13){best[i]=1;p--;k++;} else k+=size[i]; } }
  }
  memcpy(out,best.data(),n); return bv; }
