import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

from art import canvas, cue, gradient, icons, save, tune, write_wave

EXT=Path(__file__).resolve().parents[1]/'extension'
ASSETS=EXT/'assets'
INK='#233a35'
MINT='#aadebf'
CREAM='#fff0c7'
SUN='#ffd177'
LEAF='#58966c'
PLUM='#74415d'
WATER='#76dfdb'


def put(name, image):
    save(image, ASSETS/f'farm-{name}.png')


def data(name, value):
    ASSETS.mkdir(parents=True, exist_ok=True)
    (ASSETS/f'farm-{name}.json').write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n',encoding='utf-8')


def stamp(kind, fill=MINT, field=None):
    image,d=canvas()
    if field:
        d.rounded_rectangle((5,5,91,91),18,fill=field,outline=INK,width=5)
    def line(points,c=INK,w=7): d.line(points,fill=c,width=w,joint='curve')
    def poly(points,c=fill): d.polygon(points,fill=c,outline=INK,width=4)
    if kind=='hoe':
        line([(29,77),(65,24)],INK,12);line([(29,76),(65,24)],SUN,5)
        poly([(40,19),(68,16),(76,23),(82,41),(70,47),(59,33),(44,33)])
    elif kind=='can':
        d.arc((50,27,85,65),265,94,INK,9)
        poly([(23,45),(13,34),(6,38),(22,62),(31,64)],WATER)
        d.rounded_rectangle((27,36,74,75),13,fill=WATER,outline=INK,width=5)
        line([(36,45),(61,45)],CREAM,5)
    elif kind=='scythe':
        line([(27,81),(68,21)],INK,13);line([(27,80),(68,21)],SUN,6)
        poly([(21,40),(45,19),(76,15),(70,30),(55,29),(42,37)],MINT)
    elif kind in ('sprout','weed','fiber'):
        line([(48,76),(49,37)],INK,7)
        if kind=='fiber':
            for x in [32,42,53,64]: line([(x,21),(52+(x-48)//2,77)],LEAF,7)
            line([(32,58),(65,60)],SUN,7)
        else:
            poly([(47,63),(24,53),(17,30),(36,34),(50,51)],LEAF)
            poly([(48,53),(58,31),(81,25),(72,49),(52,61)],MINT)
            if kind=='weed':
                poly([(44,51),(35,28),(44,13),(52,23),(56,50)],'#dbab9a')
            else:
                d.rounded_rectangle((23,65,74,85),7,fill=PLUM,outline=INK,width=4)
    elif kind in ('chest','bin','lid'):
        poly([(16,37),(49,22),(81,35),(49,51)],MINT if kind!='chest' else SUN)
        poly([(16,37),(49,51),(49,78),(17,66)],fill)
        poly([(49,51),(81,35),(77,65),(49,78)],'#8b739d' if kind=='chest' else LEAF)
        line([(44,54),(53,54),(53,63),(44,63)],INK,4)
    elif kind=='scarecrow':
        line([(48,44),(48,84),(27,88),(71,88)],INK,7);line([(18,56),(77,56)],SUN,7)
        poly([(22,51),(72,51),(62,73),(36,73)],PLUM)
        d.ellipse((32,20,63,52),fill=CREAM,outline=INK,width=4)
        d.rounded_rectangle((22,19,73,30),4,fill=LEAF,outline=INK,width=3)
        d.ellipse((44,35,50,41),fill=INK);d.ellipse((54,35,60,41),fill=INK)
    elif kind=='fish':
        poly([(17,43),(28,33),(49,27),(69,34),(80,48),(69,63),(48,69),(30,62),(18,53),(7,67),(8,30)],WATER)
        d.ellipse((58,41,67,50),fill=INK);line([(43,37),(49,47),(43,55)],LEAF,5)
    elif kind=='rod':
        line([(20,79),(39,65),(70,22),(82,20),(82,58)],INK,5)
        line([(22,78),(66,26)],SUN,4);d.ellipse((76,55,89,68),fill=WATER,outline=INK,width=3)
    elif kind=='bobber':
        d.ellipse((28,35,68,75),fill=PLUM,outline=INK,width=5)
        d.pieslice((31,38,65,71),180,360,fill=CREAM);line([(48,20),(48,37)],INK,5)
    elif kind in ('rain','sleep'):
        if kind=='rain':
            d.ellipse((28,20,66,57),fill=CREAM,outline=INK,width=4)
            d.rounded_rectangle((17,35,79,57),10,fill=CREAM,outline=INK,width=4)
            for x in (34,51,68):line([(x,62),(x-5,77)],'#3880ad',5)
        else:
            d.ellipse((26,23,71,71),fill=SUN,outline=INK,width=4)
            d.pieslice((44,15,84,59),10,310,fill=field or MINT)
            poly([(67,22),(70,14),(72,22),(80,25),(72,28),(69,35),(67,27),(59,25)],CREAM)
    elif kind in ('pointer','coach'):
        poly([(24,15),(79,53),(58,55),(66,73),(53,80),(43,60),(25,70)],CREAM)
        if kind=='coach':d.ellipse((65,16,79,30),fill=SUN,outline=INK,width=3)
    elif kind=='close':
        line([(30,30),(66,66)],INK,10);line([(66,30),(30,66)],INK,10)
    elif kind=='options':
        for y,x in [(31,36),(48,59),(65,44)]:
            line([(23,y),(74,y)],INK,5);d.ellipse((x-6,y-6,x+6,y+6),fill=SUN,outline=INK,width=3)
    elif kind=='help':
        d.arc((32,24,64,53),190,495,INK,7);line([(55,49),(47,59)],INK,7);d.ellipse((43,67,52,76),fill=INK)
    else:
        raise ValueError(kind)
    return image


def landscape(w,h,part):
    if part=='sky':
        image,d=gradient(w,h,(109,175,185,255),(250,229,178,255))
        d.ellipse((w*.62,h*.1,w*.73,h*.72),fill='#ffe79d')
        return image
    image,d=canvas(w,h)
    rng=random.Random(7)
    if part in ('tree','trees','panorama'):
        if part=='panorama':
            d.polygon([(0,h),(0,h*.72),(w*.17,h*.27),(w*.35,h*.77),(w*.58,h*.35),(w*.8,h*.64),(w*.94,h*.41),(w,h*.67),(w,h)],fill='#739a88')
            d.polygon([(0,h*.85),(w*.22,h*.49),(w*.44,h*.78),(w*.73,h*.62),(w,h*.84),(w,h),(0,h)],fill='#3e795b')
        else:
            count=1 if part=='tree' else 9
            for i in range(count):
                x=(i+.5)*w/count; span=w/count; y=h*rng.uniform(.04,.23)
                d.rounded_rectangle((x-span*.075,y+h*.43,x+span*.075,h-1),5,fill=INK)
                d.polygon([(x,y),(x+span*.34,y+h*.24),(x+span*.45,y+h*.51),(x+span*.19,y+h*.67),(x-span*.27,y+h*.62),(x-span*.44,y+h*.4),(x-span*.31,y+h*.15)],fill=LEAF,outline=INK,width=2)
                d.polygon([(x,y+h*.06),(x-span*.33,y+h*.38),(x,y+h*.54)],fill=MINT)
                for dx,dy in [(-.09,.23),(.15,.41),(.19,.22)]:
                    xx=x+span*dx; yy=y+h*dy; d.ellipse((xx-3,yy-3,xx+3,yy+3),fill=SUN)
    elif part=='cloud':
        for x,y,r in [(53,54,31),(100,36,36),(146,50,33),(180,58,21)]:d.ellipse((x-r,y-r,x+r,y+r),fill='#fff4da')
        d.rounded_rectangle((32,53,187,81),14,fill='#fff4da')
    elif part=='bird':
        for i in range(4):
            x=24*i;dy=[0,4,7,3][i]
            d.line([(x+3,6+dy),(x+10,13),(x+20,4+dy)],fill=INK,width=2)
    elif part in ('grass','path'):
        d.rectangle((0,0,w,h),fill='#6d9f6f' if part=='grass' else '#b79d86')
        for _ in range(60):
            x=rng.randrange(w);y=rng.randrange(h);d.line((x,y,x+2,y-3),fill='#b0c98b' if part=='grass' else '#d9c9a5',width=1)
    else:
        for y in (16,33):d.rounded_rectangle((2,y,w-2,y+7),3,fill='#ead098',outline=INK,width=1)
        for x in (11,34,58):d.rounded_rectangle((x,5,x+8,h-2),3,fill='#a98569',outline=INK,width=2)
    return image


def garden_crop(color, size, variant):
    image,d=canvas()
    if variant=='seed':
        d.rounded_rectangle((24,17,73,80),10,fill=CREAM,outline=INK,width=4)
        d.rectangle((28,26,69,34),fill=color)
        d.ellipse((39,47,59,65),fill=color,outline=INK,width=3)
        return image
    if not size:
        for x,y in [(45,65),(52,72),(38,72)]: d.ellipse((x-3,y-3,x+4,y+3),fill=SUN,outline=INK,width=1)
        return image
    top=70-size*8
    d.line([(48,79),(48,top)],fill=INK,width=5)
    for sign in (-1,1):
        d.polygon([(48,top+10),(48+sign*(size*4+6),top-3),(48+sign*(size*4+11),top-3),(48+sign*(size*3+5),top+11),(48,top+18)],fill=LEAF if sign<0 else MINT,outline=INK,width=2)
    if size>=3:
        r=9+size*2;y=69
        d.rounded_rectangle((48-r,y-r,48+r,y+r),r//2,fill=color,outline=INK,width=3)
        d.rounded_rectangle((43-r//2,75-r,49,80-r),2,fill=CREAM)
    return image


def particles(index, count, color, rain=False):
    image,d=canvas(64,64)
    rng=random.Random(count)
    progress=(index+1)/(count+1)
    for _ in range(13):
        angle=rng.randrange(360)*math.pi/180
        r=rng.uniform(7,28)*progress;x=32+math.cos(angle)*r;y=36+math.sin(angle)*r
        radius=max(1,3.4*(1-progress))
        if rain:d.line((x,y-7,x-3,y+2),fill=color,width=3)
        else:d.ellipse((x-radius,y-radius,x+radius,y+radius),fill=color)
    return image


def panels():
    for name,size,bg,line in [('panel',96,CREAM,INK),('slot',72,'#f4dabe','#6e697c'),('slot-selected',72,'#d8eec6',LEAF),('ui-date-label',128,'#faf1d4',INK),('ui-day-time-panel',128,CREAM,INK),('fishing-track',48,'#c9e4df',INK),('fishing-bar-top',48,MINT,LEAF),('fishing-bar-middle',48,MINT,LEAF),('fishing-bar-bottom',48,MINT,LEAF)]:
        image,d=canvas(size,size);d.rounded_rectangle((1,1,size-2,size-2),7,fill=line)
        d.rounded_rectangle((5,5,size-6,size-6),4,fill=bg)
        put(name,image)
    for name,bg in [('title-new',MINT),('title-new-hover',SUN)]:
        image,d=canvas(150,64);d.rounded_rectangle((2,2,147,61),14,fill=INK)
        d.rounded_rectangle((6,6,143,55),10,fill=bg);put(name,image)
    image,d=canvas(96,96)
    d.rounded_rectangle((9,8,87,89),19,fill=CREAM,outline=INK,width=6)
    d.line((48,11,48,69),fill=INK,width=3);d.line((12,46,85,46),fill=INK,width=3)
    image.alpha_composite(stamp('sprout').resize((66,66),Image.Resampling.LANCZOS),(16,28))
    put('title-logo',image)
    icons(EXT/'icons',image,INK,MINT,LEAF)


def crop_data():
    crops=[('472','parsnip','樱桃萝卜','#e87990',22,47,[1,1,1,2],0),('475','potato','紫薯','#987dca',44,83,[1,1,1,2,2],.18),('474','cauliflower','银花甘蓝','#d5e1d4',65,138,[1,1,2,2,2],0),('476','garlic','香蒜','#eee2a3',28,62,[1,1,2,2],0),('478','rhubarb','莓茎','#e0746f',77,159,[1,2,2,2,2],0)]
    catalog={};rules={}
    for seed,key,name,color,price,sell,days,bonus in crops:
        phases=[f'farm-{key}-planted.png']+[f'farm-{key}-phase{i+1}.png' for i in range(len(days))]
        catalog[seed]=dict(id=seed,type=key,name=name,seedName=name+'种子',seedPrice=price,sellPrice=sell,itemId='crop-'+seed,seedIcon=f'farm-{key}-seeds.png',itemIcon=f'farm-{key}.png',phases=phases)
        rules[seed]=dict(DaysInPhase=days,NeedsWatering=True,HarvestMinStack=1,HarvestMaxStack=2 if bonus else 1,ExtraHarvestChance=bonus,RegrowDays=-1,HarvestMethod=0)
        put(key+'-seeds',garden_crop(color,0,'seed'))
        put(key,garden_crop(color,5,'item'))
        for i,file in enumerate(phases):save(garden_crop(color,i,'plot'),ASSETS/file)
    data('catalog',catalog);data('crops',rules)


def motion():
    def frame(name,time,xy=(32,32),pivot=(48,48),scale=.54,rotation=0):
        return dict(png=f'assets/farm-{name}.png',durationMs=time,position=list(xy),origin=list(pivot),scale=scale,rotationRad=rotation)
    def group(name,space,start,frames): return dict(id=name,space=space,startMs=start,frames=frames)
    def burst(name,color,count=6,rain=False):
        for i in range(count):put(f'{name}-{i}',particles(i,count,color,rain))
        return [frame(f'{name}-{i}',52,pivot=(32,32),scale=1) for i in range(count)]
    hoe=[frame('hoe',80,(23,15),rotation=-.66),frame('hoe',65,(28,22),rotation=-.32),frame('hoe',120,(38,39),rotation=.22)]
    water=[frame('watering-can',95,(20,21),rotation=-.18),frame('watering-can',245,(20,23),rotation=-.53),frame('watering-can',75,(20,22))]
    cut=[frame('scythe',75,(42,19),rotation=.65),frame('scythe',60,(34,28),rotation=1.6),frame('scythe',100,(24,39),rotation=2.2)]
    harvest=[frame('parsnip',85,(32,38)),frame('parsnip',90,(32,20),rotation=.16),frame('parsnip',110,(32,10),rotation=-.16)]
    actions={'hoe':[group('hoe','farmer',0,hoe),group('soil','tile',145,burst('tilth','#b58161'))],
             'water':[group('spray','farmer',0,water),group('water','tile',95,burst('spray',WATER,rain=True))],
             'harvest':[group('lift','farmer',0,harvest),group('light','tile',35,burst('harvest-sparks',SUN))], 'plant':[]}
    events=dict(hoe=dict(commitMs=145,effectEndMs=457),water=dict(commitMs=95,effectEndMs=440),harvest=dict(commitMs=60,effectEndMs=390,coinDelayMs=170),plant=dict(commitMs=0,effectEndMs=0))
    shake=dict(initialMaxShakeRad=.071,startMsForWater=110,referenceTickRate=60,shakeRateRadPerTick=.023,maxShakeDecayRadPerTick=.003,tailRotationDivisorPerTick=1.35,tailStopThresholdRad=.004)
    data('action-manifest',dict(version=1,referenceTickRate=60,anchors=dict(farmer={k:[0,0] for k in actions}),actions=actions,events=events,cropShake=shake))
    data('weed-action',dict(version=1,anchors=dict(farmer={'scythe':[0,0]}),actions={'scythe':[group('cut','farmer',0,cut),group('leaves','tile',135,burst('clippings',MINT))]},events=dict(scythe=dict(commitMs=135,effectEndMs=450)),sounds=dict(scythe=['weed-swordswipe-1','weed-swordswipe-2'],weedCut=['weed-cut'])))


def audio():
    notes=[67,None,71,74,69,67,None,64,62,None,67,71,69,None,66,62,67,71,74,None,76,74,71,67,69,None,71,66,64,62,None,67]
    tune(ASSETS/'farm-music-window.wav',notes,[(43,50,55),(45,52,57),(47,50,54),(38,45,50)],beat=.39)
    effects=[('hoeHit',155,.29,.55,.7),('dirtyHit-1',270,.18,.69,.52),('dirtyHit-2',220,.16,.87,.52),('wateringCan-1',188,.43,1.32,.8),('wateringCan-2',260,.39,1.3,.78),('wateringCan-3',276,.42,1.15,.74),('harvest',698,.32,1.45,.1),('coin',943,.35,1.22,.06),('smallSelect',445,.13,1.22,.04),('bigSelect',394,.29,1.5,.12),('bigDeSelect',523,.24,.65,.12),('weed-swordswipe-1',241,.22,.74,.8),('weed-swordswipe-2',209,.26,.57,.8),('weed-cut',625,.35,.56,.6),('breathin',290,.3,1.48,.6),('breathout',310,.34,.58,.64)]
    for i,(name,f,d,g,n) in enumerate(effects):cue(ASSETS/f'farm-sfx-{name}.wav',f,d,g,n,i)
    rng=random.Random(19);rate=22050
    write_wave(ASSETS/'farm-sfx-rain.wav',[(rng.random()-.5)*.20*(.7+.3*math.sin(7*i/rate)**2)*min(1,i/300,(4*rate-i)/2500) for i in range(rate*4)],rate)


def main():
    panels()
    for name,kind in [('hoe','hoe'),('watering-can','can'),('scythe','scythe'),('weed','weed'),('fiber','fiber'),('expansion-chest','chest'),('expansion-scarecrow','scarecrow'),('expansion-shipping-bin','bin'),('expansion-shipping-bin-lid','lid'),('fish','fish'),('fishing-rod','rod'),('bobber','bobber')]:put(name,stamp(kind))
    for name,kind in [('close','close'),('options','options'),('sleep','sleep'),('coach','coach'),('help','help'),('rain','rain')]:put('ui-'+name,stamp(kind,field=CREAM))
    for part,size in [('sky',(720,140)),('panorama',(720,162)),('trees',(610,100)),('tree',(96,160)),('cloud',(224,86)),('grass',(96,54)),('path',(96,44)),('fence',(72,48)),('bird',(96,24))]:put('theme-'+part,landscape(*size,part))
    for name,background,stripe in [('soil','#875b54','#b68168'),('soil-wet','#40575c','#66908a')]:
        image,d=canvas();d.rounded_rectangle((2,13,93,84),14,fill=background,outline=INK,width=4)
        for y in (30,48,66):d.arc((12,y-8,83,y+13),189,343,fill=stripe,width=5)
        put(name,image)
    put('cursor-default',stamp('pointer'));put('cursor-hand',stamp('coach'))
    for i in range(4):
        image,d=canvas(32,32)
        for j in range(3):
            x=(i*6+j*12+4)%31;y=(i*7+j*8)%30;d.line((x,y,x-5,y+13),fill=('#c8fff5' if j==0 else WATER),width=2)
        put(f'rain-{i}',image)
    crop_data();motion();audio()


if __name__=='__main__':main()
