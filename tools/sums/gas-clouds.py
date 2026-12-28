#!/usr/bin/env python3
"""How many Gas Arrow clouds a Fire Trap sets off: the play-through behind "every second cloud".

usage: python3 tools/sums/gas-clouds.py

Someone shoots at an enemy that stays put, and throws a trap whenever a use is ready and enough clouds lie there.
From the game's text: a cloud lasts 4 seconds; Fire Trap holds 2 uses and each takes 6 seconds to come back.
Ours: a throw takes half a second or a whole one, the trap goes off as it lands, and it reaches every cloud.
The share is of the clouds someone would lay who only ever shoots, because that is what the sums count.
"""
LASTS, BACK, HOLDS, LONG = 4.0, 6.0, 2, 3600.0


def share(shot, throw, wait_for):
    t, clouds, laid, lit, uses, back = 0.0, [], 0, 0, HOLDS, None
    while t < LONG:
        while back is not None and back <= t:   # one use comes back at a time
            uses += 1
            back = back + BACK if uses < HOLDS else None
        clouds = [c for c in clouds if c + LASTS > t]
        if uses and len([c for c in clouds if c + LASTS > t + throw]) >= wait_for:
            t += throw
            lit += len([c for c in clouds if c + LASTS > t])
            clouds = []
            uses -= 1
            back = back if back is not None else t + BACK
        else:
            t += shot
            clouds.append(t)
            laid += 1
    return lit / (LONG / shot)


if __name__ == '__main__':
    got = []
    for shot in (0.55, 0.65, 0.73):
        for throw in (0.5, 1.0):
            for wait_for in (3, 4):
                s = share(shot, throw, wait_for)
                got.append(s)
                print(f'a shot every {shot} s, a throw of {throw} s, waiting for {wait_for} clouds: {s:.2f} of the clouds')
    print(f'{min(got):.2f} to {max(got):.2f}')
