#include "lua.h"
#include "lauxlib.h"
#include "lualib.h"
#include <stdio.h>
#include <stdlib.h>
int luaopen_bit(lua_State*L); int luaopen_utf8(lua_State*L);
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define K EMSCRIPTEN_KEEPALIVE
#else
#define K
#endif
static lua_State*L;
static int tb(lua_State*L){lua_getglobal(L,"debug");lua_getfield(L,-1,"traceback");lua_pushvalue(L,1);lua_pushinteger(L,2);lua_call(L,2,1);return 1;}
/* runs boot.lua; the result stays on the stack until the next call */
K const char*w_boot(const char*file){L=luaL_newstate();luaL_openlibs(L);luaopen_bit(L);lua_settop(L,0);
 lua_getglobal(L,"package");lua_getfield(L,-1,"preload");lua_pushcfunction(L,luaopen_utf8);lua_setfield(L,-2,"lua-utf8");lua_settop(L,0);
 lua_pushcfunction(L,tb);if(luaL_loadfile(L,file)||lua_pcall(L,0,1,1))return lua_pushfstring(L,"ERR %s",lua_tostring(L,-1));return lua_tostring(L,-1);}
K const char*w_ask(const char*q){lua_settop(L,0);lua_pushcfunction(L,tb);lua_getglobal(L,"ASK");lua_pushstring(L,q);if(lua_pcall(L,1,1,1))return lua_pushfstring(L,"ERR %s",lua_tostring(L,-1));return lua_tostring(L,-1);}
extern int w_zero; int w_strip = 0;
K void w_mode(int zero,int strip){w_zero=zero;w_strip=strip;}
K void w_gc(void){lua_settop(L,0);lua_gc(L,LUA_GCCOLLECT,0);lua_gc(L,LUA_GCCOLLECT,0);}
K int w_kb(void){return lua_gc(L,LUA_GCCOUNT,0);}
#ifndef __EMSCRIPTEN__
int main(int c,char**v){static char b[1<<20];puts(w_boot(v[1]));fflush(stdout);while(fgets(b,sizeof b,stdin))puts(w_ask(b));fprintf(stderr,"lua KB %d\n",w_kb());return 0;}
#endif
