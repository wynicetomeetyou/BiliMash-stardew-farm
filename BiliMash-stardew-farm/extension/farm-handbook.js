/* Four pages of existing instructions in the original menu frame. */
(() => {
  'use strict';
  if(globalThis.BiliMashFarmHandbook)return;
  function create({asset,onOpen,onCoach}){
    const help=document.createElement('details');help.className='farm-help';
    const summary=document.createElement('summary');summary.textContent='玩法指引';summary.title='打开农场手册';summary.onclick=()=>{if(!help.open)onOpen();};
    const body=document.createElement('div');body.className='farm-help-body';const heading=document.createElement('div');heading.className='farm-handbook-title';const title=document.createElement('strong');title.textContent='农场手册';const close=document.createElement('button');close.type='button';close.className='farm-handbook-close';close.setAttribute('aria-label','关闭玩法指引');const icon=document.createElement('img');icon.src=asset('farm-ui-close.png');icon.alt='';close.append(icon);close.onclick=()=>{help.open=false;summary.focus();};heading.append(title,close);
    const tabs=document.createElement('div');tabs.className='farm-handbook-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','手册章节');
    const pages=[
      ['种田',`<p><strong>目标：</strong>把真实视频种成防风草，收获时把视频存进背包。仅支持 B 站桌面首页，最多同时种3块田，各自保留原视频与生长进度。</p><ol><li><strong>锄地：</strong>选「1 锄头」，左键点视频封面。</li><li><strong>播种：</strong>选「2 防风草种子」，左键点刚翻好的同一块田。</li><li><strong>浇水：</strong>选「3 喷壶」，左键点已播种的田。</li><li><strong>下雨：</strong>右上角点雨云图标即可浇湿所有生长中的作物，无需观看视频，也没有次数门槛。雨只浇水，睡觉后才生长；空地也能看雨景。</li><li><strong>过夜：</strong>点「睡觉进入下一天」。重复「浇水 → 过夜」，累计 4 次浇水后过夜才成熟；每次睡觉推进所有田地，但漏浇水的那块不会生长。</li><li><strong>收获：</strong>右键点成熟作物本身，得到防风草和关联视频。背包满时先放回一个视频。</li></ol><p>1—3 选工具，4—9 选视频。Esc 或右上角关闭按钮退出农场，再次进入或刷新首页会从第1天重新开始。</p>`],
      ['视频背包',`<p><strong>六格视频背包：</strong>4—9 格只收纳真实视频，保留原始标题、封面和链接。</p><ol><li>选有封面的背包格，左键点击页面空白处放回视频。</li><li>按 Esc 退出农场，再点放回的视频打开原链接。</li><li>背包满时，成熟作物会保留；先放回一个视频再收获。</li></ol><p>收获的视频也会按顺序加入设置菜单的「本局待看清单」。点击标题或「打开下一条」可直接新标签打开原视频，不必先放回页面。「已打开」仅表示点过链接，不表示看完。把鼠标停在视频格上可查看完整标题和操作说明。视频只在本局保留。刷新首页或退出后再次进入农场，会清空背包与放置视频，恢复原卡片。打开原链接请在重新开局前完成。</p>`],
      ['除草',`<p><strong>除草设置：</strong>每行填一个不想看的标题关键词，点击「保存关键词」。符合条件的封面显示原版杂草。</p><ol><li>点击独立「镰刀」按钮，再左键点杂草封面。</li><li>清理成功后，本地隐藏对应视频，获得 1 份纤维。</li><li>「撤销除草」恢复最近清理的视频，扣回对应纤维。</li></ol><p>匹配不会自动隐藏视频；已开垦田地、已收入背包或放置的视频受到保护。</p>`],
      ['恢复',`<p><strong>退出：</strong>Esc 或面板右上角关闭按钮恢复普通浏览、原页面背景与导航样式，退出后可打开本局放回的视频。</p><p><strong>重新开局：</strong>每次打开或刷新首页、退出后再次进入农场，都会清空上一局的田地、作物、视频背包、放置位置和纤维，从第1天重新开始。音乐、音效和除草关键词保留。多个首页标签共用一局，新开首页也会重置。</p><p><strong>撤销锄地：</strong>先在设置菜单点选田地；只清除所选田地和作物，保留其他田地、日期和已收获物品。</p><p><strong>一键恢复：</strong>打开 Edge 工具栏中的本扩展图标，再点「还原全部页面与背包」，会清空视频背包、农场进度、除草设置与记录，并恢复仍在页面上的原视频。</p><p>直接控制下雨是BiliMash快捷规则；无需观看时长。刷新首页或重新开局会清空田地、背包和本局待看清单。</p>`]
    ];
    pages[0][1]=pages[0][1].replace('把真实视频种成防风草','在真实视频封面种作物').replace('选「2 防风草种子」，左键点刚翻好的同一块田。','点「2 种子」挑选品种，再点刚翻好的同一块田。').replace('累计 4 次浇水后过夜才成熟','防风草累计 4 次浇水后过夜才成熟；其他作物按各自原版天数').replace('得到防风草和关联视频','得到该作物和关联视频');
    pages.push(['更多玩法',`<p><strong>五种春季作物：</strong>防风草4天、土豆6天、花椰菜12天、蒜4天、大黄13天。每局各有3包种子和500g；这是本局体验配置。土豆可能额外产出。</p><ol><li><strong>种子商店：</strong>设置菜单中购买种子，种子格切换品种。</li><li><strong>出货箱：</strong>收获后放入农产品，睡觉结算金币；睡前可取回。卖作物不会删除视频。</li><li><strong>春日收集包：</strong>五种作物各交一份，解锁本局原版稻草人。</li><li><strong>视频木箱：</strong>自己创建分组，把已收纳视频加入并依次打开。分组不增加六格容量。</li><li><strong>钓视频：</strong>抛竿后等咬钩，按住接鱼，到绿色区域松开；接住后选择收纳或放生。候选来自当前页面，失败不隐藏视频。</li></ol><p>以上在本局有效，刷新清空。出货、商店、视频分组和钓视频为BiliMash融合玩法；不模拟原版完整商店解锁或钓鱼系统。</p>`]);
    const sections=[];function select(index,focus=false){[...tabs.children].forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;sections[i].hidden=i!==index;});if(focus)tabs.children[index].focus();}
    for(const [i,[name,html]]of pages.entries()){const tab=document.createElement('button');tab.type='button';tab.textContent=name;tab.id=`farm-handbook-tab-${i}`;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',`farm-handbook-page-${i}`);tab.onclick=()=>select(i);tab.onkeydown=e=>{let next;if(e.key==='ArrowRight')next=(i+1)%pages.length;if(e.key==='ArrowLeft')next=(i+pages.length-1)%pages.length;if(e.key==='Home')next=0;if(e.key==='End')next=pages.length-1;if(next!==undefined){e.preventDefault();e.stopPropagation();select(next,true);}};tabs.append(tab);const section=document.createElement('div');section.className='farm-handbook-page';section.id=`farm-handbook-page-${i}`;section.setAttribute('role','tabpanel');section.setAttribute('aria-labelledby',tab.id);section.innerHTML=html;sections.push(section);}
    const start=document.createElement('button');start.type='button';start.textContent='带我做当前步骤';start.onclick=()=>{help.open=false;onCoach();};
    const overview=document.createElement('p');overview.textContent='可以玩什么：种视频收进背包；右上角直接下雨浇水；用镰刀整理不想看的推荐。进入农场后，长按未耕种的视频封面约1秒也能直接收纳，普通点击使用工具。点底栏手形图标「带我操作」，会选好当前步骤的工具，并标出该点的真实封面。';sections[0].prepend(overview,start);
    const captureGuide=document.createElement('p');captureGuide.textContent='快速收纳：长按未耕种的视频封面约1秒，不必切换模式。移开鼠标或切换工具可取消长按。已有作物的田地仍需成熟后右键收获，长按不会跳过生长。';sections[1].prepend(captureGuide);
    const direct=document.createElement('p');direct.textContent='不用输入关键词也能玩：选镰刀，点不想看的普通视频封面，确认「标记这条视频」，再点杂草清理。更多玩法中的「撤销标记」可取消未清理的标记；「撤销除草」恢复已清理视频并扣回纤维。只影响你选中的BV，不修改B站服务器推荐。';sections[2].prepend(direct);
    const uploader=document.createElement('p');uploader.textContent='有明确 UP 主链接的视频，标记后可预览本页同 UP 视频；核对列表后再批量标记。已有田地和背包视频受保护，批量标记也能撤销。';sections[2].append(uploader);
    body.append(heading,tabs,...sections);help.append(summary,body);select(0);return help;
  }
  globalThis.BiliMashFarmHandbook=Object.freeze({create});
})();
