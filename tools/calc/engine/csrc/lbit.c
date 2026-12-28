/* the bit library LuaJIT has built in (signed 32-bit results) */
#include "lua.h"
#include "lauxlib.h"
#include <stdint.h>
static uint32_t B(lua_State*L,int i){double d=luaL_checknumber(L,i);union{double d;uint64_t u;}b;b.d=d+6755399441055744.0;return(uint32_t)b.u;}
#define R(x) return lua_pushnumber(L,(int32_t)(x)),1
#define V(n,op) static int n(lua_State*L){uint32_t a=B(L,1);int i,t=lua_gettop(L);for(i=2;i<=t;i++)a op B(L,i);R(a);}
V(b_and,&=) V(b_or,|=) V(b_xor,^=)
static int b_tobit(lua_State*L){R(B(L,1));}
static int b_not(lua_State*L){R(~B(L,1));}
static int b_shl(lua_State*L){R(B(L,1)<<(B(L,2)&31));}
static int b_shr(lua_State*L){R(B(L,1)>>(B(L,2)&31));}
static int b_sar(lua_State*L){R((int32_t)B(L,1)>>(B(L,2)&31));}
static int b_rol(lua_State*L){uint32_t a=B(L,1),n=B(L,2)&31;R(a<<n|a>>(-n&31));}
static int b_ror(lua_State*L){uint32_t a=B(L,1),n=B(L,2)&31;R(a>>n|a<<(-n&31));}
static int b_swap(lua_State*L){R(__builtin_bswap32(B(L,1)));}
static int b_hex(lua_State*L){uint32_t a=B(L,1);int n=lua_isnone(L,2)?8:(int32_t)B(L,2),i;const char*h="0123456789abcdef";char s[8];if(n<0)n=-n,h="0123456789ABCDEF";if(n>8)n=8;for(i=n;--i>=0;a>>=4)s[i]=h[a&15];lua_pushlstring(L,s,n);return 1;}
/* OR64, AND64 and XOR64 of Data/Global.lua, step for step the same sums */
#define W2(n,op) static double n(double a,double b){int32_t h=((int32_t)U(floor(a/4294967296.0)) op (int32_t)U(floor(b/4294967296.0)))&0x1FFFFF;int32_t l=(int32_t)U(a-floor(a/4294967296.0)*4294967296.0) op (int32_t)U(b-floor(b/4294967296.0)*4294967296.0);return h*4294967296.0+l;}
#include <math.h>
static uint32_t U(double d){union{double d;uint64_t u;}b;b.d=d+6755399441055744.0;return(uint32_t)b.u;}
W2(or2,|) W2(and2,&) W2(xor2,^)
#define V2(n,f) static int n(lua_State*L){int i,t=lua_gettop(L);double r;if(lua_isnoneornil(L,2)){if(lua_isnoneornil(L,1))lua_pushnumber(L,0);else lua_settop(L,1);return 1;}r=luaL_checknumber(L,1);for(i=2;i<=t&&i<=8&&!lua_isnil(L,i);i++)r=f(r,luaL_checknumber(L,i));lua_pushnumber(L,r);return 1;}
V2(b_or64,or2) V2(b_and64,and2) V2(b_xor64,xor2)
static const luaL_Reg F[]={{"or64",b_or64},{"and64",b_and64},{"xor64",b_xor64},{"band",b_and},{"bor",b_or},{"bxor",b_xor},{"tobit",b_tobit},{"bnot",b_not},{"lshift",b_shl},{"rshift",b_shr},{"arshift",b_sar},{"rol",b_rol},{"ror",b_ror},{"bswap",b_swap},{"tohex",b_hex},{0,0}};
int luaopen_bit(lua_State*L){luaL_register(L,"bit",F);return 1;}
