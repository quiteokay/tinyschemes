# family: 350 px square above the nameplate, centred on the face. animals: whole picture
import cv2,sys
src=sys.argv[1]
F={'anthony':('anthony',35),'satia':('satia',31),'ayman':('ayman',33),'lena':('lena',32),'heidi':('heidi',38),'gpa':('grandpa-arlan',36),'mom':('mom',20),'gma':('grandma-nancy',18)}
for k,(f,x) in F.items():
    i=cv2.imread(f'{src}/family/{f}.png')[0:350,x:x+350]; cv2.imwrite(f'avatars/{k}.webp',cv2.resize(i,(288,288),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
for k in 'dog cat bear rabbit raccoon owl fox moose'.split():
    i=cv2.imread(f'{src}/guests/{k}.png'); cv2.imwrite(f'avatars/{k}.webp',cv2.resize(i,(288,288),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
