// Project copy, media and tree coordinates.
const portfolio = (()=>{
  const records = {
    fracstack: {
      title: 'FracStack', subtitle: 'FRACTAL ANALYSIS · PYTHON', kind: 'OPEN SOURCE',
      x: 310, y: 418, path: 'M706 654 C701 586 552 550 486 497 S378 448 310 418', width: 6,
      deck: 'Two patterns can have the same fractal dimension and very different gaps.',
      body: 'I built FracStack to measure how patterns fill space across scales. Capacity dimension (D₀) tracks how the number of occupied boxes grows as the grid gets finer. Information dimension (D₁) accounts for how evenly the pattern fills those boxes. Correlation dimension (D₂) gives dense regions more weight by counting nearby pairs of points.',
      tags: ['Python', 'Fractal analysis', 'Image processing'], link: ['Explore the code', 'https://github.com/apdill/FracStack'], related: ['retinal', 'design', 'fluency']
    },
    fluency: {
      upstream: 'retinal',
      title: 'Fractal Fluency', subtitle: 'COMPUTER VISION · UNDER SUBMISSION', kind: 'UNDER SUBMISSION',
      x: 510, y: 253, path: 'M723 462 C714 390 631 388 597 346 S552 277 510 253', width: 4.7,
      deck: 'Can a model trained on coastlines measure the fractal dimension of a branching network?',
      body: 'I trained DenseNet121 and a vision transformer (ViT-B/16) to estimate fractal dimension. We call a model fluent when its prediction error falls within the uncertainty of box counting. We test that criterion on a family of shapes left out of training.',
      samples:[
        ['coastline','Coastline','An irregular coastline with inlets and scattered islands'],
        ['mountain','Mountain profile','A jagged height profile with peaks at several scales'],
        ['branch','Branching network','A network of fine branches extending from larger limbs']
      ],
      tags: ['Fractal dimension', 'Computer vision', 'Generalization'], related: ['fracstack', 'nnis']
    },
    retinal: {
      title: 'Retinal Neuron Fractality', subtitle: 'NEURONS · ELECTRODE DESIGN', kind: 'PUBLICATION',
      junction: 'nnis',
      deck: 'Could an electrode connect more effectively to retinal neurons if its pattern of branches matched theirs?',
      body: 'I studied how mouse retinal neurons grew on carbon nanotube electrodes. Between days 7 and 17, their branches spread across a larger area while their average fractal dimension fell from about 1.20 to 1.10. The geometry an implant needs to match can itself change during contact.',
      tags: ['Neurons', 'Electrode design', 'Fractal resonance'], link: ['Read the publication', 'https://www.mdpi.com/2306-5354/11/8/823'], related: ['nnis', 'fluency', 'fracstack']
    },
    nnis: {
      upstream: 'retinal',
      title: 'NNIS', subtitle: 'NEURONAL INSTANCE SEGMENTATION', kind: 'IN PROGRESS',
      x: 1030, y: 388, path: 'M735 522 C763 478 864 462 908 442 S993 402 1030 388', width: 5,
      deck: 'Where does one neuron end and the next begin in a microscopy image?',
      body: 'I use synthetic neuronal networks to train a model to assign each neuron its own mask. That makes it possible to study individual cells within a field of neuronal tissue.',
      tags: ['Instance segmentation', 'Microscopy', 'Deep learning'], related: ['retinal', 'fluency']
    },
    design: {
      title: '13&9 Collaboration', subtitle: 'FRACTAL PATTERN ANALYSIS', kind: 'IN PROGRESS',
      x: 1070, y: 677, path: 'M705 666 C737 619 845 674 919 673 S1019 671 1070 677', width: 4.7,
      
      body: 'In my collaboration with 13&9 Design, I use fractal measurements to compare visual patterns and inform design choices.',
      link: ['13&9 Design website', 'https://www.13and9design.com/'],
      extraLinks: [['13&9 Design on LinkedIn', 'https://www.linkedin.com/company/13-9-design/']],
      showcase: {
        title: 'Fractal Chapel',
        src: 'https://www.13and9design.com/wp-content/uploads/HAA4.jpg',
        page: 'https://innocad.at/project/fractal-chapel/',
        alt: 'Daylight passes through white screens perforated with branching patterns around wooden benches and a sculpted wooden altar.',
        caption: 'At University Hospital Graz, daylight filters through fractal openings in the chapel screens. INNOCAD architecture designed the space with 13&9 Design and Fractals Research.',
        credit: 'Photograph © Paul Ott'
      },
      tags: ['Fractal analysis', 'Design', 'Pattern recognition'], related: ['fracstack', 'fluency']
    },
    'area-plasticity': {
      title:'Neuronal Network Criticality', subtitle:'GROWTH · SPIKING NETWORKS', kind:'IN PROGRESS',
      x:420,y:670,left:true,path:'M713 709 C649 673 606 691 550 684 S466 676 420 670',width:4.5,
      deck:'Can a network grow toward the point where a burst of activity just sustains itself?',
      body:'In my simulation, neurons adjust their growth to reach a target firing rate. As their branches grow and retract, they change which cells can excite one another. I measure how far bursts spread as those connections change.',
      question:'How does the balance between growth and external input change the lifetime of a burst?',
      tags:['Neural dynamics','Simulation'],related:['nnis','retinal','fracstack']
    },
    robot: {
      title:'Other Projects', subtitle:'ROBOTICS',kind:'ARCHIVE',secondary:true,
      x:975,y:725,path:'M713 735 C785 701 881 753 975 725',width:2.6,
      body:'My early experiments with motion sensing included a gesture-controlled robot arm.',
      tags:['Arduino','Robotics'],related:['about']
    },
    resume: {
      title:'Résumé', subtitle:'2026 · PDF', kind:'RÉSUMÉ', root:true,
      x:578,y:932,path:'M720 765 C702 803 670 813 651 855 S607 917 578 932',width:3.2,
      link:['Open résumé (PDF)','artifacts/Aiden_Dillon_Resume_2026.pdf'], related:['education','contact']
    },
    education: {
      title: 'Education', subtitle: 'PHYSICS · MATHEMATICS', kind: 'BACKGROUND / EDUCATION', root: true,
      x: 470, y: 862, left: true, path: 'M720 765 C681 795 620 797 580 823 S505 849 470 862', width: 4,
      
      body: 'I studied Physics at Cal Poly San Luis Obispo, with a minor in Mathematics (2018–2022), before beginning doctoral research at the University of Oregon in 2022.',
      outputTitle: 'Research experience', outputs: ['2020 · Simulation-based analysis of sparse carbon nanotube networks for biosensing at Cal Poly.', '2021 · Research data collection design and academic poster presentations at Cal Poly.', '2022–present · Graduate research in fractals, neurons, computer vision, and electrode design at the University of Oregon.'],
      tags: ['Physics', 'Mathematics', 'Simulation'], related: ['about', 'retinal']
    },
    about: {
      title: 'Aiden Dillon', subtitle: 'PHYSICS PH.D. CANDIDATE', kind: 'BACKGROUND / ABOUT', root: true, center: true,
      x: 735, y: 904, path: 'M720 765 C713 817 752 845 735 904', width: 5,
      deck: 'Physics Ph.D. candidate, University of Oregon.',
      body: 'I started with a question about retinal implants. If an electrode matches the branching geometry of a neuron, what happens when the neuron grows on it? That question led me from cell cultures and microscopy to writing software that measures fractal dimension. Now I train vision models on generated patterns and simulate how growing networks carry activity.',
      outputTitle: 'Methods & skills', outputs: ['Python, PyTorch, deep learning, and computer vision.', 'Image analysis, microscopy, and cell culture.', 'Physics, fractal analysis, and neural interface research.'],
      tags: ['Eugene, Oregon', 'University of Oregon'], related: ['resume','education', 'contact', 'retinal']
    },
    contact: {
      title: 'Contact', subtitle: 'EMAIL · GITHUB · LINKEDIN', kind: 'BACKGROUND / CONTACT', root: true,
      x: 980, y: 853, path: 'M720 765 C772 802 808 790 854 815 S934 840 980 853', width: 3.7,
      
      body: 'Email me about a project or research collaboration.',
      tags: ['Eugene, Oregon'], link: ['aidend@uoregon.edu', 'mailto:aidend@uoregon.edu'],
      extraLinks: [['GitHub', 'https://github.com/apdill'], ['LinkedIn', 'https://www.linkedin.com/in/aidendillon/']], related: ['about']
    }
  };

  // Each selectable tip opens a concrete outcome or artifact.
  const tips = [
    {
      id: "box-counting",
      artifact: {
        title: 'One branching pattern, two grid sizes',
        panels: [
          ['box-grid-256.png','256 px · 43 boxes','Coarse grid over the branching test image, with occupied squares shaded.'],
          ['box-grid-128.png','128 px · 102 boxes','The same branching image under a finer grid with more occupied squares.']
        ],
        caption: 'Each tinted square contains at least one foreground pixel. Halving the box width raises the count from 43 to 102. At 8 pixels, 2,225 boxes are occupied. Fitting all six scales with the grid fixed at the upper left gives D₀ ≈ 1.13 for this branching image.',
        download: ['box-counts.csv','Download counts at six scales (CSV)'],
        images:[{
          file:'fracstack-koch.png',title:'A reference shape',
          alt:'Koch snowflake outline, three progressively finer grids, and a fitted line on a log-count versus log-width plot.',
          caption:'Each segment of the ideal Koch boundary splits into four segments one-third as long. Its capacity dimension is log(4) / log(3), about 1.26. In the plot, smaller boxes lie to the left, so D₀ is the magnitude of the downward slope.'
        }]
      },
      deck: "How quickly does a pattern occupy more boxes as the grid gets finer?",
      body: "Lay a grid over the same image at several box sizes. At each size, count the boxes that intersect the pattern. On a log–log plot of count against inverse box size, the slope estimates the box-counting dimension over the scales examined.",
      parent:'fracstack',x:215,y:300,title:'Capacity Dimension',left:true,path:'M310 418 C280 391 293 321 215 300'},
    {
      id:'information-dimension', parent:'fracstack', title:'Information Dimension',
      x:313,y:230,left:true,path:'M310 418 C282 365 341 306 313 230',
      artifact:{images:[
        {
          title:'Where the pixels fall',file:'fracstack-box-mass.png',
          alt:'A branching outline on a grid of 256-pixel boxes. Darker boxes contain a larger share of the foreground.',
          caption:'This grid has 43 occupied boxes. The fullest contains 8.5% of the foreground pixels. If all 43 boxes held equal shares, their entropy would be log₂(43), or 5.43 bits. The uneven distribution shown here gives 4.70 bits.'
        },
        {title:'From entropy to dimension',file:'fracstack-entropy.png',
        alt:'Entropy rises from 4.28 bits at a box width of 256 pixels to 10.59 bits at 8 pixels. The fitted slope gives an information dimension of 1.24.',
        caption:'For each box, p is its share of the foreground. Shannon entropy is −Σ p log₂(p), summed over occupied boxes. Here each point averages four grid placements, so it can differ from the single grid above. The slope against log₂(1 / box width) gives D₁ ≈ 1.24 over 8–256 pixels.'
        }]}
    },
    {
      id:'fracstack-app', parent:'fracstack', title:'Desktop App',
      x:249,y:486,left:true,path:'M310 418 C293 448 276 475 249 486',
      deck:'How much does a measurement change when I change the way I process an image?',
      body:'I built a private desktop app around FracStack to compare those choices across a batch. I can sweep through thresholds, switch edge detection on and off, and export the results to CSV. For D₁ and D₂, I can count each foreground pixel equally or weight it by its intensity.',
      artifact:{icon:'fracstack-current.png',caption:'FracStack for desktop',
        images:[{file:'fracstack-correlation.png',title:'Choosing the fit range',
          alt:'The desktop app shows the sample tree next to a log–log plot of the correlation sum and its fitted line.',
          caption:'In the app, I can drag the endpoints of the fit and apply the same range to a batch. For this tree, fitting box widths from 8 to 128 pixels gives D₂ ≈ 1.65.'},
        {file:'fracstack-lacunarity.png',title:'Measuring gaps alongside dimension',
          alt:'Lacunarity falls from 3.55 to 1.02 as the sliding window grows from 1 to 423 pixels.',
          caption:'I can save a lacunarity curve for each image in the same run. Small windows over this tree can be entirely empty or full. At 423 pixels, almost every window covers a similar amount of the tree.'}]}
    },
    {
      id: "published-paper",
      link: records.retinal.link,
      deck: "The branching geometry of retinal neurons changed as they interacted with an electrode.",
      body: "The study used in vitro images of mouse retinal neurons interacting with carbon nanotube electrodes. The finding matters for implant design because the geometry an electrode is meant to match can itself change during contact.",
      parent:'retinal',x:724,y:398,title:'Published paper',path:'M717 423 C720 413 722 407 724 398',fork:'M724 398 C730 369 755 364 773 334'},
    {
      id: 'retinal-micrograph', parent: 'published-paper', title: 'Cell culturing',
      x: 635, y: 188, left:true, path: 'M724 398 C728 361 707 345 678 316 S652 272 655 252 C659 220 647 205 635 188',
      crown: 'M635 188 C623 171 609 169 591 157 S560 126 541 114 S497 100 467 78',
      artifact: {
        images: [
          {file:'retinal-published-sem.webp', title:'Cells on the electrode',
           alt:'Blue cell bodies and orange processes on a textured gray surface.',
           caption:'A false-colored electron micrograph shows the culture at 17 days. Blue marks cell bodies and orange marks the processes connecting them. Scale bar, 25 µm.'},
          {file:'retinal-fluorescence.webp', title:'The whole culture',
           alt:'Red neurons cover a square electrode, with green glial cells concentrated around its edges.',
           caption:'Fluorescence microscopy at 17 days shows how neurons (red) and glia (green) occupy the electrode and the surrounding surface. Scale bar, 500 µm.'},
          {file:'electrode-sem.webp', title:'The electrode surface',
           alt:'Two grayscale electron micrographs show a nanotube sidewall and a branching pattern viewed from above.',
           caption:'The side view shows the vertically aligned nanotubes (10 µm scale bar). The overhead view shows a patterned electrode (250 µm scale bar). The cultures in this study grew on square electrodes.'},
          {file:'retinal-network-trace.webp', title:'Tracing the network',
           alt:'Thin red traces follow neuronal processes across a fluorescence micrograph.',
           caption:'At 17 days, the red overlay follows processes identified by the tracing algorithm across the network. Scale bar, 200 µm.'}
        ],
        paperCredit:true
      }
    },
    {
      id: 'retinal-box-counting', parent: 'published-paper', title: 'Box counting',
      x: 804, y: 140, sharedFork:true, path: 'M773 334 C786 311 778 292 765 270 S746 233 753 212 C763 183 800 174 804 140',
      crown: 'M804 140 C807 113 799 103 780 88 S744 56 740 28',
      artifact: {
        file:'retinal-box-counting.png', paperCredit:true,
        alt:'Two rows show a neuron in fluorescence, its isolated branching trace, and a scaling plot. The fitted dimensions are 1.18 at 7 days and 1.11 at 17 days for the two examples.',
        caption:'Each row follows one neuron from micrograph to traced branches to a scaling plot. Counting the grid boxes touched by the trace at several box widths gives its fractal dimension from the magnitude of the log–log slope. The top row shows a neuron at 7 days in culture and the bottom row one at 17 days.'
      }
    },
    {
      id: 'retinal-morphology', parent: 'published-paper', title: 'Time evolution',
      x: 949, y: 263, sharedFork:true, path: 'M773 334 C790 307 822 308 854 310 S906 307 924 292 S944 275 949 263',
      crown: 'M949 263 C957 244 960 230 979 217 S1044 209 1072 182 S1108 154 1162 146',
      artifact: {
        file: 'retinal-morphology.png',
        alt: 'Bar chart comparing 7 and 17 days in culture. Mean fractal dimension falls from about 1.20 to 1.10, normalized process length decreases, and convex hull area increases.',
        caption: 'At day 17, the branches spanned a larger area on average and had a lower fractal dimension than at day 7. Each color has its own vertical scale. Error bars show the standard error of the mean.'
      }
    },
    {
      id:'microscopy-masks', parent:'nnis', title:'GAN translation',
      x:1253,y:329,path:'M1030 388 Q1124 393 1163 365 T1253 329',
      artifact:{
        file:'nnis-gan-comparison.png',
        comparison:['nnis-generated-mask.png','nnis-gan-translation.png'],
        caption:'Slide across the generated network to see how a generative adversarial network (GAN) renders the same branches in the style of our microscope images.'
      }
    },
    {
      id:'network-growth', parent:'nnis', title:'Network growth',
      x:1101,y:280,path:'M1030 388 Q1079 339 1101 280',
      artifact:{
        file:'nnis-network-growth.webp',video:'nnis-network-growth.webm',
        alt:'Green simulated neurons extend branching processes across a dark field.',
        caption:'A simplified simulation follows the generated cells as their branches grow across the field.'
      }
    },
    {id:'correlation-dimension',parent:'fracstack',title:'Correlation Dimension',
      x:226,y:375,left:true,path:'M310 418 C266 409 265 375 226 375',
      deck:'How often do two points in a pattern fall close together?',
      body:'Fractional mass gives dense boxes more influence. If a box holds twice the share of the foreground, it contributes four times as much to the sum of squared shares. The slope of the log correlation sum against log box width estimates D₂.',
      artifact:{file:'fracstack-correlation.png',alt:'Sample tree and correlation scaling fit in FracStack.',caption:'On the app’s sample tree, a fit from 8 to 128 pixels gives D₂ ≈ 1.65.'}},
    {id:'lacunarity',parent:'fracstack',title:'Lacunarity',
      x:191,y:429,left:true,path:'M310 418 C264 412 240 439 191 429',
      deck:'A gap can be large at one scale and disappear at another.',
      body:'Slide a square window over every possible position in the image and count foreground pixels. Lacunarity compares the variance of those counts to their mean squared.',
      artifact:{file:'fracstack-lacunarity.png',alt:'Lacunarity decreases as box width increases.',caption:'The ten measurements in this curve come from the same tree as the interactive example.'}},
    {id:'morphological-growth',parent:'area-plasticity',title:'Morphological growth',
      x:225,y:590,left:true,path:'M420 670 C365 662 354 619 312 609 S273 589 225 590',
      artifact:{images:[{file:'growing-axons.webp',video:'growing-axons.webm',title:'Growing directed connections',
          alt:'Blue dendrites spread across a dark field as thin purple axons branch between cells.',
          caption:'The current model grows axons (purple) and dendrites (blue) separately. Where an axon contacts another cell’s dendrites, activity can travel from the first cell to the second.'},{file:'growing-network.png',title:'A network of 200 neurons',
          alt:'A dense field of branching green and yellow simulated neurons interspersed with open dark regions.',
          caption:'A separate simulation with 200 neurons. The branches determine which cells can connect, even where several neighbors are close together.'}]}},
    {id:'avalanches',parent:'area-plasticity',title:'Neuronal avalanches',
      x:243,y:659,left:true,path:'M420 670 C344 657 318 686 243 659',
      deck:'When does a sequence of spikes become one avalanche?',
      body:'I group consecutive steps above the median population activity into a burst. Its size is the number of spikes above that threshold, summed over the burst.',
      artifact:{images:[{file:'growing-avalanches.png',title:'How large can a burst get?',
          alt:'Log–log distributions of avalanche sizes for 25, 50, 100 and 200 neurons. Larger networks extend farther to the right.',
          caption:'In an earlier version of the model, I ran two simulations per network size with the same total external input. I counted spikes above the median activity during each uninterrupted burst. The largest avalanche grew from 1,414 excess spikes at 25 neurons to 10,856 at 200.'}]}},
    {id:'scaling',parent:'area-plasticity',title:'Finite-size scaling',
      x:280,y:733,left:true,path:'M420 670 C363 680 345 741 280 733',
      deck:'What changes when the network grows from 25 to 200 neurons?',
      body:'In one experiment I kept total external input constant. In the second I held input per neuron constant, so larger networks received more external events overall.',
      artifact:{images:[{file:'growing-drive.png',title:'Does the network approach criticality?',
          alt:'With total input fixed, the estimated branching ratio rises toward one. With input per neuron fixed, it stays near 0.96.',
          caption:'A branching ratio of one means activity replaces itself on average. With total input held fixed, the estimate rose from 0.948 to 0.988. Holding input per neuron fixed kept it near 0.96. The approach to one depends on how the network is driven, so these runs alone cannot establish criticality.'}]}},
    {
      id: "arduino-robot-arm",
      link: ['Watch the demonstration', 'https://www.youtube.com/watch?v=u0LKt7FbUtw&t=104s'],
      videoPreview: 'https://i.ytimg.com/vi/u0LKt7FbUtw/hqdefault.jpg',
      deck: "A motion sensor supplies the input. Servo motors turn it into movement.",
      body: "This earlier Arduino build used an MPU 6050 to track movement and drive the arm. The video shows how the physical arm follows the person controlling it.",
      parent:'robot',x:1200,y:732,title:'Arduino robot arm',path:'M975 725 C1076 693 1122 748 1200 732'}
  ];

  const methods={
    fracstack:'For box width ε, D₀ is the slope of log N against log(1/ε). D₁ uses Shannon entropy −Σ pᵢ log pᵢ in place of log N. D₂ uses −log Σ pᵢ². These slopes depend on the selected scale range.',
    lacunarity:'For foreground mass M in a sliding box, Λ = 1 + Var(M) / E(M)². Empty windows are included. The example uses all complete windows at each size.',
    'area-plasticity':'Activity below a target rate promotes growth. Growth changes connectivity, which changes activity in turn. The size experiments used an earlier contact model. The new axon simulation illustrates a separate version with directed connections.',
    avalanches:'For population spike count A(t), the threshold θ is the floor of the median after discarding the first 20% of each run. Size S = Σ (A(t) − θ) over consecutive steps above θ. Bursts that touch either observation boundary are excluded.',
    scaling:'Each point averages two runs. The branching estimate comes from the decay of activity correlations across time lags. A value near 1 alone does not establish scale invariance.',
    fluency:'Training and testing use different pattern families to probe generalization. Slider values control generation. A finite drawing can have a measured dimension different from its input value.',
    nnis:'A foreground mask groups pixels belonging to the network. Instance segmentation goes further by assigning pixels to individual cells, even where branches cross.'
  };
  for(const [key,value] of Object.entries(methods))(records[key]||tips.find(t=>t.id===key)).method=value;
  return {records,tips};
})();
if(typeof module!=='undefined')module.exports=portfolio;
