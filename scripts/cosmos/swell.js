// A still illustration in three planes: open sea, the typist, and breaking surf.
// Coordinates follow the 1080 x 1440 poster, painted at double resolution.
function typist({ g, shape, gradient, oval, rect }) {
  const ink = '#102039',
    sea = '#698398',
    sun = '#fff4d9',
    skin = '#e89b72',
    rust = '#944d42';
  const line = (d, color = ink, w = 1.6) => shape(d, null, color, w);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Trousers and the foreshortened desk.
  shape(
    'M862 968Q876 1101 730 1158L526 1155 448 1278 347 1246 400 1098Q447 1010 623 1006L713 962Z',
    gradient(572, 993, 600, 1160, '#405572', ink, '#071329'),
  );
  shape('M492 1076L749 1042 648 1062 702 1074 551 1115Z', '#0b1c31');
  for (const [x, y] of [
    [97, 850],
    [289, 1114],
    [648, 1050],
  ])
    shape(`M${x} ${y}h26l-13 650h-21Z`, gradient(x, y, x + 24, y, '#122639', '#8b654b', '#302630'));
  shape(
    'M26 814L460 783 689 1072 274 1149Z',
    gradient(195, 818, 544, 1109, '#865039', '#db9560', '#aa6544', '#f0b478'),
    sun,
    2,
  );
  shape('M26 814L274 1149 689 1072 684 1101 272 1181 26 837Z', '#53342f');
  shape(
    'M274 1149L689 1072 684 1101 272 1181Z',
    gradient(274, 1150, 684, 1080, '#724337', '#ae704a', '#5a382d'),
    '#eda975',
  );
  for (let i = 0; i < 52; i++) {
    const k = random();
    line(`M${26 + 434 * k} ${814 - 31 * k}l${248 - 19 * k} ${335 - 46 * k}`, '#59221235', random() * 1.3);
  }
  shape('M69 840L294 1111 624 1040 449 876Z', '#251c2f66');
  // Notebook. Both edges parallel to the hinge share a vanishing direction.
  shape('M195 864L414 841 592 1017 360 1055 199 878Z', ink);
  shape(
    'M195 855L412 833 592 1008 359 1046Z',
    gradient(201, 873, 570, 984, '#506175', '#f1eee0', '#79889a'),
    sun,
    2,
  );
  shape('M391 889L450 883 508 940 447 948Z', '#8396a6', '#586270');
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 6; j++) {
      const x = 219 + 11 * i + j * 20,
        y = 865 + 12.1 * i - j * 2.7;
      shape(`M${x} ${y}l16 -2 9 9 -16 2Z`, j === 0 && i === 0 ? '#e47f45' : ink);
    }
  shape('M84 601Q83 590 92 593L260 727Q267 733 270 747L358 1046 346 1049 189 857Z', '#17253a', '#f3cd9c', 2);
  shape('M99 617L256 741 342 1010 203 844Z', gradient(99, 760, 341, 841, '#445b70', '#182e45', '#051829'));
  g.save();
  g.transform(0.72, 0.65, 0.355, 1, 111, 641);
  for (let i = 0; i < 20; i++) {
    let x = 7 + (i % 5) * 6;
    for (let j = 0; j < 4; j++) {
      let w = 9 + random() * 23;
      rect(x, 5 + i * 9, w, 2.7, 1, ['#62ecdc', '#fff8e1', '#ffae87', '#93cdff'][Math.floor(random() * 4)]);
      x += w + 5;
    }
  }
  rect(8, 193, 12, 4, 0, '#caffea');
  g.restore();
  line('M286 962Q191 996 178 966C119 895 81 1068 129 1248', ink, 4);
  // Far sleeve and hand, then the shirt and its wind-blown tie.
  const shade = '#8194ac',
    cotton = gradient(583, 856, 901, 681, '#8195b1', '#e4e9ee', '#fffae9');
  shape('M703 700Q632 710 571 800L457 795 447 852Q575 897 613 861L714 807Z', cotton, ink);
  shape('M575 796L538 823 588 816 542 849 471 833 462 854Q618 916 643 814L627 768Z', shade);
  g.save();
  g.translate(35, 4);
  shape(
    'M434 797L418 791Q397 786 369 795L316 819 294 861Q291 874 305 868L330 838 359 833 337 848 325 873Q331 880 340 874L359 852 354 868Q356 878 365 873L380 855 389 853 382 865Q384 872 393 868L405 847Q430 853 423 832L438 833Z',
    skin,
    rust,
    2,
  );
  line('M327 821L365 806 410 797M355 827L385 816', '#ffdfae', 4);
  g.restore();
  shape('M454 787L491 788 481 851 442 844Z', '#e5e8ed', shade);
  shape(
    'M711 636C831 684 884 746 912 852L965 1004 927 1001 957 1039Q884 1013 840 1072L715 1072 635 954 624 798 659 708Z',
    cotton,
    sea,
    1.6,
  );
  shape(
    'M713 715L844 790 805 780 893 923 840 889 883 968 817 953 859 1013 761 1056 665 942 630 812 675 749Z',
    '#8c9eb4',
  );
  shape('M783 722Q875 803 881 880L850 841 868 896 792 796Z', '#fffdf2');
  shape('M659 730L632 739 645 775Q637 902 554 930L601 950Q672 876 660 775L679 760Z', ink);
  shape(
    'M580 657L657 597L734 668 667 752 624 705Z',
    gradient(606, 680, 676, 738, '#69353a', '#b96043', '#fbad73'),
  );
  shape('M723 636L762 670 679 774 653 736Z', '#fffaed', '#b9c2c7', 2);
  // Face in profile. The headphones cover the ear, not the jaw.
  shape(
    'M501 604L563 531 673 583 631 674 593 719Q583 733 565 720L540 702 527 702 525 694 515 691 515 680 490 675 506 638Z',
    gradient(507, 657, 613, 634, '#ffcb93', '#d7825b', '#9b4b40'),
    rust,
    2,
  );
  shape('M520 621L562 634 536 640 522 634Z', '#562d2b');
  line('M519 643Q531 654 544 652', '#341e29', 3);
  line('M496 673L508 674M516 691L533 689', rust, 2);
  line('M530 704L569 725 583 723', '#ffc78a', 3);
  const hair = gradient(573, 508, 648, 664, '#564545', '#212237', '#0a192b');
  shape(
    'M485 649Q453 608 492 560L464 581Q476 537 534 521L502 514 561 505Q590 477 662 511L647 493 703 536 733 541 714 554 745 587 718 581 738 630 713 613 716 656 687 631 687 659 643 636 594 663 566 610 569 647Q547 633 550 588L519 643 523 596 489 661 498 614Z',
    hair,
  );
  for (let i = 0; i < 46; i++) {
    const a = random(),
      x = 485 + a * 97,
      y = 621 + random() * 51;
    line(
      `M${580 + random() * 50} ${506 + random() * 28}Q${x - 21} ${518 + random() * 54} ${x} ${y}`,
      i % 6 ? '#101d2ac2' : '#95716977',
      0.6 + random() * 2,
    );
  }
  for (let i = 0; i < 25; i++) {
    const t = random();
    line(
      `M603 ${508 + 66 * t} Q${694 + 40 * t} ${488 + 104 * t} ${736 + 32 * random()} ${545 + 95 * t}`,
      i % 3 ? '#172035' : '#875547a0',
      1.4,
    );
  }
  line('M552 511Q583 484 637 507Q675 523 663 594', ink, 25);
  line('M555 504Q598 482 637 513Q666 534 660 595', '#647687', 8);
  line('M559 501Q603 483 638 511', sun, 3);
  oval(638, 615, 48, 58, '#0a1828', 0.31);
  oval(646, 612, 42, 52, gradient(618, 579, 672, 646, '#ffffe9', '#788997', '#e3f4fa'), 0.31);
  oval(648, 612, 33, 43, ink, 0.31);
  oval(649, 611, 28, 38, '#35465a', 0.31);
  line('M642 660C626 757 767 872 637 978Q532 1061 366 1029', ink, 3);
  // Close hand with separated fingertips resting on the keyboard.
  shape(
    'M538 907L478 894 423 888Q410 887 392 893L363 907 345 932Q345 942 356 939L375 920 393 916 366 936 357 953Q360 961 372 956L395 935 412 930 385 952 381 967Q385 975 394 968L421 948 437 946 415 967Q411 980 425 976L458 954Q489 958 508 950L541 951Z',
    gradient(443, 886, 424, 976, '#ffd9a6', '#e48c65', '#ae5947'),
    rust,
    2,
  );
  line('M355 930L370 912 403 899 426 897M384 929L407 913M404 931L429 919M429 942L451 930', '#ffca95', 3);
  shape(
    'M718 716C749 690 801 718 809 785L855 965Q859 1010 815 1024L776 1015 754 1024 680 1008 655 1016 546 977 555 899 717 908Q659 783 718 716Z',
    gradient(669, 1010, 756, 742, '#9badc0', '#e3e9eb', '#fffbed'),
    shade,
    1.5,
  );
  shape(
    'M716 909L683 823 737 891 793 881 740 904 774 926 698 918 725 954 679 935 650 971 659 919 615 966 606 929 567 957 682 1005 652 1011 540 974 550 903Z',
    '#8296af',
  );
  shape('M773 741L813 821 793 807 829 918 809 904 821 972 792 947 806 994 850 975 816 805Z', '#fff8df');
  line('M716 910Q748 897 786 882M730 829L769 871M753 1000L786 987', shade, 2);
  shape('M523 888L575 898 558 984 502 964Z', '#f6f5e9', shade, 2);
  oval(531, 948, 5, 5, shade);
}
function swell() {
  field(
    `
 float horizon=82.+.034*x;
 float depth=y-horizon;
 float z=max(.001,depth/1360.);
 vec2 sea=vec2((x-530.)/(232.*z+25.),8.*log(.06+z));
 float wind=clouds(sea*1.7);
 float swell=clouds(sea*vec2(2.,3.)+wind*2.);
 float chop=clouds(sea*vec2(5.,13.)+swell*3.);
 float visibility=smoothstep(0.,.49,z);
 float light=mix(.45+(wind-.5)*.42*smoothstep(.01,.17,z),swell*.64+chop*.36,visibility);
 vec3 deep=vec3(.026,.145,.217), pale=vec3(.51,.692,.756);
 c=mix(deep,pale,smoothstep(.18,.82,light));
 c+=vec3(.34,.39,.4)*smoothstep(.64,.79,chop)*visibility;
 c=mix(c,vec3(.55,.653,.745),.57*exp(-z*9.));
 c*=.74+.26*smoothstep(355.,640.,y);
 c+=vec3(.65,.64,.53)*pow(x/1080.,4.)*(.56+.47*chop*visibility);
 c+=vec3(.46,.52,.51)*smoothstep(.65,.84,light)*smoothstep(.12,.48,z);
 vec3 sky=mix(vec3(.65,.74,.81),vec3(1.,.97,.9),x/1160.);
 c=mix(sky,c,smoothstep(-5.,4.,depth));
 vec2 foamUV=p/vec2(165.,120.);
 float billow=clouds(foamUV*1.34+clouds(foamUV*1.7)*1.8);
 float froth=clouds(foamUV*5.4+billow*4.);
 float mist=clouds(foamUV*19.+froth*4.);
 float surface=billow*.55+froth*.26+mist*.19;
 float distant=bell((y-735.+.12*x+155.*sin(x*.006)+180.*(billow-.5))/88.);
 c=mix(c,vec3(.83,.95,.99),smoothstep(.5,.71,surface)*distant*.88);
 vec4 figure=texture2D(layer,coord);
 c=mix(c,figure.rgb,figure.a);
 // A wave rises over the right hip, breaking diagonally towards the camera.
 float crest=1230.-.47*(x-436.)-284.*bell((x-33.)/178.)+67.*sin(x*.0078)-135.*bell((x-917.)/103.);
 float dist=y-crest+(surface-.5)*384.;
 float wave=smoothstep(-40.,85.,dist);
 float cap=bell((dist-71.)/156.);
 float lace=smoothstep(.43,.59,surface+.09*cap);
 vec3 water=mix(vec3(.047,.208,.263),vec3(.48,.76,.78),sat(light+.24*cap));
 vec3 white=mix(vec3(.52,.74,.79),vec3(1.,.996,.94),sat(1.55*mist+.16*chop-.08));
 float streaks=bell((surface-.52)*32.);
 water=mix(water,white,sat(cap*(.3+.74*lace)+.41*streaks*lace+.25*smoothstep(.54,.65,surface)));
 c=mix(c,water,wave*sat(1.4-.63*exp(-abs(dist)/84.)));
 c=mix(c,white,cap*lace*.56);
 c+=.22*bell((dist+43.)/76.)*smoothstep(.49,.69,mist);
 c*=1.-.52*smoothstep(1230.,1490.,y);
 c+=.05*(hash(p)-.5);
 `,
    -10,
    { layer: paint(typist) },
  );
  for (let i = 0; i < 5800; i++) {
    const x = random() * 1170;
    const y =
      1230 -
      0.47 * (x - 436) -
      284 * exp(-(((x - 33) / 178) ** 2)) +
      67 * sin(x * 0.0078) -
      135 * exp(-(((x - 917) / 103) ** 2)) -
      random() ** 3 * 305 +
      random() * 95;
    if (x < 860 && y < 1000 && x > 257) continue;
    point(x, y, 0, 1 + random() ** 4 * 8, random() * 0.94, [0.83, 0.96, 1]);
  }
  particles();
  renderer.render(scene, camera);
}
