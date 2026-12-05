# 磁带与日记

一个可在本地操作的个人互动网站。使用 Vite、React、TypeScript，房间为单张摄影背景与百分比点击区域，录音机和日记为可关闭的特写。

## 启动

需要 Node.js 20.19+ 或 22.12+，建议使用当前 LTS。在本目录打开终端。

```powershell
npm install
npm run build
npm run preview
```

打开 http://127.0.0.1:4173 。此方式已完成构建和浏览器实际操作验证，全部图片与测试音频都在项目里，运行时无需第三方素材服务。

开发模式使用 `npm run dev`，地址为 http://127.0.0.1:5173 。本次 Codex 沙箱中的 esbuild 无法读取项目上层目录，开发模式在该环境中未通过启动验证。构建与 preview 运行正常。

日记按浏览器、协议、主机和端口分别保存。继续写日记时使用相同地址。4173 和 5173 的日记库相互独立。直接双击 index.html 无法启动 React 项目。

## 操作

- 写日记时点「夹入当前磁带」，即可把播放器当前装入的曲目保存到本篇。再次翻到这篇时，点纸签上的「播放这盘」才会播放。可以换成当前磁带或取下纸签。自制磁带的音频仍来自同一浏览器的磁带库。

- 点击桌上的录音机或日记，进入对应特写。使用书外的「返回房间」、Escape 或点击特写外的背景关闭。
- 日记右侧的彩色磁带标签控制当前装入的音乐。点击播放或暂停会保留文字、光标、阅读位置和音频进度，标签跟随原有磁带和自制磁带的名称与颜色。手机端标签位于纸页顶部。当前日记数据没有关联磁带字段，此处显示当前播放器的曲目。
- 点击房间中台灯可见的灯罩或灯座区域，选择「关灯、微光、常亮、明亮」。特写顶部的灯泡按钮提供同样控制。设置保存在此浏览器的 localStorage 中，首次渲染即恢复，房间和两个特写共享同一设置。灯光用局部遮光与暖光叠层，以及摄影素材亮度调整实现，编辑控件有独立的可读性处理。
- 点击录音机旁的「磁带收纳盒」，选择一盘磁带装入。机身「换带」键也可以轮换已有磁带。舱门会轻微打开、换带、合上，上一盘暂停并归零，再点击机身播放键开始新一盘。关闭特写或进入日记时保持音乐播放。
- 日记首次打开与点击「新的一页」时，直接显示今天日期和空白编辑页。输入非空白标题、正文或成功插入照片后才保存并加入目录。目录优先显示标题，未填写标题时显示正文首句，当前篇带有小书签标记。
- 手机端以右页单页阅读和编辑，点击页边「目录」书签浏览旧文。正文区域可以滚动，工具按钮保持在书外。
- 每个文字段落后有「插入照片」。插入后自动增加一个文字段落，可以继续写字或插入更多图片。支持多选图片与删除图片。
- 标题、正文、图片插入和图片删除都会触发 IndexedDB 保存。页脚显示当前篇真实的「保存中」「已保存」或「保存失败」，失败时提供重试。
- 右页日期旁的「…」菜单提供「删除本篇」。确认框包含日记标题或首句与日期，取消会保留编辑内容。只有持久化删除成功才移出目录并提示「已删除」，失败时保留日记并提供重试。删除后打开相邻的一篇，最后一篇删除后回到空白编辑页。
- 地址栏用 `view=room`、`view=recorder`、`view=diary` 表示当前界面。旧的 `feature=music` 地址会转为录音机界面，刷新和浏览器前进、后退均按对应界面打开。

## 上传自己的音乐

打开录音机特写，点击桌面上的收纳盒，再点击「录入新磁带」。文件选择器支持 MP3、WAV、M4A、AAC、OGG、FLAC、Opus 等音频，实际可用格式由当前浏览器的解码能力决定。

选定文件后会先检查能否播放，通过后使用去掉扩展名的文件名作为默认名称。可以修改名称和纸标签颜色，再点击「确认保存」。显示「已保存」后，新磁带会加入盒内列表，点击即可装入，再按机身播放键开始播放。取消选文件或取消制作都不会写入空记录。

自制磁带下方的「改名与换色」可修改信息。每盘磁带使用稳定 UUID，编辑后 ID 保持一致。删除需要确认，删除成功后才移出收纳盒。删除当前装入的磁带会暂停播放并回到第一盘原有磁带，日记的文字和图片可继续读取。

浏览器存储空间不足、文件损坏、格式无法播放时会显示具体原因。保存失败时保留制作中的信息供重试，列表在事务成功后更新。

音乐使用 `src/tape-storage.ts` 管理单独的 IndexedDB 数据库 `cassette-and-diary-music`，版本为 1，`tapes` 对象仓库以稳定 ID 为主键。每条记录包含名称、颜色、原始文件名、创建时间和完整音频 Blob。播放时创建临时 Object URL，换带时释放旧 URL。刷新和关闭浏览器后，使用同一浏览器配置打开相同网址即可重新装入播放。

当前项目的日记数据没有磁带关联字段或关联列表。音乐导入与日记编辑分别使用各自的数据库。盒内「存于此浏览器」说明其保存范围，清除该站点数据会清除自制磁带。

## 替换项目内置素材

所有素材位于 `public/assets/`，所有素材路径、名称、说明和点击区域统一配置在 `src/assets.ts`。

| 素材 | 当前文件 |
| --- | --- |
| 房间背景 | `public/assets/room.png` |
| 录音机特写 | `public/assets/recorder-closeup.png` |
| 打开的日记特写 | `public/assets/diary-closeup.png` |
| 特写外缘纯桌面 | `public/assets/desk-closeup.png` |
| 磁带 A | `public/assets/audio/tape-a.wav` |
| 磁带 B | `public/assets/audio/tape-b.wav` |
| 磁带 C | `public/assets/audio/tape-c.wav` |
| 第一版封面素材 | `public/assets/covers/tape-a.jpg`、`tape-b.jpg`、`tape-c.jpg` |

替换音频时，把自己的 MP3、WAV、M4A 等浏览器支持的音频放进 `public/assets/audio/`，再修改 `src/assets.ts` 中对应磁带的 `audio` 路径。例如 `audio: 'assets/audio/my-song.mp3'`。修改 `name` 和 `color` 会同时更新桌面磁带与舱门里的纸标签。路径省略 `public/`，不要添加开头斜线。第一版的风景封面文件仍在素材目录中，当前磁带外观使用彩色纸标签。

房间图可直接替换同名文件。使用其他比例或位置的图片时，修改 `room.width`、`room.height` 和 `recorder`、`diary` 的 `left`、`top`、`width`、`height`。区域以原图百分比计算，同一图片容器内的按钮会一起缩放。手机端略放大并居中裁切两侧背景，两件物品保留在可视范围内。更换构图后需重新检查手机端物件是否完整。

替换素材后重新运行 `npm run build`。摄影素材当前均为 1536 × 1024 的 AI 生成图。音频为三段各 48 秒的原创合成测试旋律。录音机的外壳、格栅、金属和实体按键底图来自摄影素材，操作按钮、计数器、音量、彩色标签、转动带轮和舱门动画为独立网页元素。日记纸面直接承载可编辑文字、照片和目录。

特写图片位置在 `src/assets.ts` 的 `closeups` 中管理。机身控制位置与纸面可编辑区域在 `src/style.css` 中按图片百分比定位。更换角度时，需要同步调整 `.cassette-door`、`.device-keys`、`.counter`、`.device-volume`、`.book-spread` 的百分比，并检查手机裁切。

## 新增特写素材与出图提示词

首页素材是斜向房间全景，无法直接提供空舱门和摊开的纸面。本次已使用内置 imagegen，参考首页 `room.png` 补齐以下三张单独素材，文件路径见上表。后续补图时可继续以首页和这些特写作为参考。

录音机特写需要保留空舱门与无字按键，方便网页覆盖标签和可操作控件。可使用下列提示词。

> Photorealistic 1536x1024 closeup of the same dark gray portable cassette recorder on the reference dark walnut desk, almost directly overhead, aligned vertically. Warm tungsten light from upper right. Show real charcoal plastic shell thickness, brushed metal speaker grille, metallic keys and warm edge highlights. Device at x27–74%, y5–91%. Empty dark rectangular transparent cassette bay at x34–66%, y40–61%, no cassette or reels. Five blank physical keys at x34–66%, y72–82%. Small empty mechanical counter above right of bay, side volume wheel. Leave empty desk to the right for three HTML tapes. No text, logos, numbers, loose tapes or hands.

打开的日记需要等宽页面、中间书脊与完整空白纸面。可使用下列提示词。

> Photorealistic 1536x1024 overhead closeup of the same burgundy leather diary OPEN on the reference dark walnut desk. Warm tungsten lamp lighting from upper right. Symmetric horizontal spread, leather bounds x6–94%, y8–92%. Equal blank ivory pages, center seam exactly x50%. Usable page interiors x10–47% and x53–90%, y13–85%. Fine paper fibers, subtle page curvature, deep center spine shadow, stacked paper edges and worn leather cover visible. Pen at far right desk edge. No text, lines, drawings, hands or interface.

外缘桌面需要纯木纹，避免把首页上的物件放大后重复出现在特写边缘。可使用下列提示词。

> Photorealistic overhead 1536x1024 photograph of only the empty dark walnut desktop from the reference room. Full bleed uninterrupted dark brown wood grain, fine natural wear, warm tungsten light strongest upper right fading darker lower left, low saturation. No recorder, notebook, lamp, pen, objects, text or border.

房间图使用内置 imagegen 生成。生成提示词如下。

> Photorealistic interior photography, landscape 3:2 image, fixed eye-level slightly downward view of a dark walnut writing desk in a quiet dim room at night, low saturation warm tungsten desk lamp at far right, gentle amber pool of light. On the LEFT half of desk a vintage black and brushed silver portable cassette tape recorder fully visible, centered at x=30%, y=65%. On RIGHT half of desk a closed burgundy leather diary fully visible centered x=70%, y=70%, a pen beside it. Camera close enough that both objects occupy large clear regions, desk fills bottom two thirds, subtle plaster wall and dark window in upper third. Realistic materials, natural grain, soft shadows, nostalgic intimate mood, no people, no text, no labels, no typography. This is a clickable website room background.

## 保存实现

`src/storage.ts` 管理版本为 1 的 IndexedDB 数据库 `cassette-and-diary`。`entries` 对象仓库以日记 UUID 为主键，每条记录包含标题、时间和有序正文块。图片以原始 File / Blob 保存在对应日记的块中，显示时临时创建 Object URL，组件释放时回收。

每次修改只更新对应日记记录，图片和文字在同一事务中提交。未完成或失败的写入保留在当前页面，并在离开整个网页时触发浏览器的未保存提示。关闭日记特写不会取消事务。存储空间不足或浏览器拒绝存储时会显示失败状态与重试按钮。

`src/useJournal.ts` 管理编辑草稿、按篇保存状态与删除后的选择。`src/storage.ts` 按日记 ID 串行执行写入。确认删除时立即阻止该 ID 的后续写入，尚未执行的保存会被取消，已开始的事务结束后才执行删除事务。删除成功后继续阻止该 ID 的迟到保存，删除失败则恢复最新内容的保存并显示删除重试。原有数据库和记录格式兼容。

`src/useRoomNavigation.ts` 根据物件点击区域在当前屏幕上的边界计算推近中心和偏移。房间与特写共用 360 毫秒过渡，返回时反向进行，动画途中可以返回或通过历史记录改变目标。特写在退出时暂留以完成淡出，房间构图可以恢复到原始位置。减少动态效果时使用 120 毫秒淡入淡出。

日记存放于当前设备的浏览器中，清除该站点数据会清空日记。第一版尚无跨设备同步和导出。

## 实际验证

在本机 Chrome 无头浏览器中，通过构建后的 preview 验证。第一版的数据保存流程已验证如下。

- 初次进入不会自动播放，点击播放后音频时间推进、带轮转动，暂停后带轮停止。
- 播放 A 后进入日记，音频保持播放且时间继续推进。
- 切到 B 后暂停并归零 A，页面始终只有一个 audio 元素，B 可正常播放、暂停、调整音量。
- 新建两篇日记，其中一篇在文字之间插入图片，刷新后两篇日记、图片与前后文字均保留。
- 从 IndexedDB 读取图片并与上传文件逐字节比较，原始文件完整保留。
- 修改旧日记后立即关闭并重新打开，修改仍在。再次刷新后仍保留，另一篇日记未受影响。
- 删除图片并刷新，图片保持删除状态。
- 390px、320px 手机视口检查原图物件坐标落在对应点击区域，日记单页编辑无横向溢出。
- 将视口高度缩到 420px，检查键盘占用屏幕后仍有可滚动编辑区域。
- TypeScript 检查与 Vite 生产构建通过，浏览器流程未出现 JavaScript 异常。

手机验证使用桌面 Chrome 的视口模拟，尚未在真实 iOS / Android 手机及其软键盘上测试。测试音频已验证浏览器解码和播放进度，最终听感可换成自己的文件后调整。

本次特写重做另外使用隔离浏览器先加载第一版实际页面，创建两篇旧日记并插入原始照片，再切换到新版页面读取同一 IndexedDB。已验证旧文与图片读取、旧文修改后立即关闭和刷新、另一篇日记保留、新建日记与长文多张照片保存。测试记录仅存在于隔离浏览器中。

新版还验证了舱门换带动画、舱内标签同步、播放与暂停后的带轮状态、在日记中连续播放、音量键盘操作、左右页等宽、手机目录书签，以及 320px / 390px 下的操作区域。420px 高度的视口用于模拟键盘占位并验证输入和插图。

截图放在项目旁的 `outputs/previews/`，包括录音机播放中、日记空白页和日记含照片时的桌面及手机截图。

## 音乐导入验证

在隔离的 Chrome 浏览器配置中，将项目原有测试旋律编码为真实 MP3，验证以下流程。

- 选择 MP3 后默认名称来自文件名，命名、选色和确认保存均成功，IndexedDB 中的文件字节与原文件逐字节一致。
- 取消文件选择、取消制作、选择损坏文件均不会产生磁带记录，损坏文件显示无法播放的提示。
- 模拟 IndexedDB 抛出 `QuotaExceededError`，显示存储空间不足提示，列表没有新增记录，也没有显示「已保存」。恢复写入后可直接重试成功。
- 编辑名称和颜色后 UUID 保持一致。刷新后可找到并播放，完全关闭浏览器再使用同一测试配置启动后仍能播放。
- 自制音乐在日记打开后继续播放，切回原有磁带时自制音乐停止，实际播放共用页面上唯一的 audio 元素。
- 音乐导入前已有的日记文字和照片可正常读取。取消删除保留磁带，确认删除当前磁带后停止播放，已有日记文字和图片仍保留。
- 390px 手机视口完成选文件、命名、选色、保存和换带。420px 高度模拟软键盘占位时可以输入并保存。
- 收纳大量磁带后可滚动浏览到「录入新磁带」，390px 和 320px 页面无横向溢出。
- TypeScript 检查与生产构建通过。

预览截图为 `outputs/previews/music-box-desktop.png`、`music-box-mobile.png` 和 `music-import-mobile.png`。截图内的自制磁带来自隔离验证配置。真实手机软键盘尚未测试，存储空间不足通过故障注入模拟验证。

## 本轮日记与镜头优化验收

本轮在独立 Chrome 测试环境完成以下验收。

- 新建两篇有文字与原始照片的日记，取消删除后内容仍在。人为延长一条已经开始的 IndexedDB 写入，同时排入下一次编辑保存，再立即确认删除。刷新后被删 ID 没有重现，相邻篇的文字与照片仍在。
- 注入持久化删除失败后，目录和正文保持可用，并显示重试。重试成功后删除最后一篇，回到可直接输入的空白页。
- 注入保存失败后，页脚显示「保存失败」，恢复写入并重试后显示「已保存」。删除全部日记后，原先导入的自制磁带仍保留。
- 连续进出未填写新页、仅输入空白字符及尝试插入无效图片，均未增加日记记录。已有无标题日记以正文首句在目录中显示。
- 桌面与 390px、320px 视口分别检查两个物件的点击位置、镜头推近方向和返回后的房间边界。返回后的构图尺寸与进入前一致，退出过程中仍保留可见的渐隐特写。
- 快速连点只增加一次界面历史记录，动画中返回和前进、后退没有产生错位。旧参数自动规范为当前界面地址，刷新后保持对应界面。
- 桌面和手机视口在进入、退出日记和录音机时，音频播放时间持续推进。减少动态效果模式取消缩放并使用短淡入淡出。
- 手机菜单触点至少 44px。将视口高度缩到 420px 模拟键盘占位，验证长文、多张照片、继续输入、纸面滚动与书外返回入口。真实 iOS / Android 软键盘尚未实机验证。
- TypeScript 检查及 Vite 生产构建通过，浏览器流程未出现 JavaScript 异常。

桌面截图为 `outputs/previews/journal-optimized-desktop.png`，手机截图为 `journal-optimized-mobile-390.png` 与 `journal-optimized-mobile-320.png`。`room-camera-transition.webm` 是进入与退出两个特写的短录屏，录屏仅包含画面。

## 日记音乐与台灯验证

使用导入的真实测试 MP3 验证了日记快捷暂停、原进度续播、曲名与标签颜色跟随，以及编辑文字、光标、焦点和阅读位置保留。录音机换带后日记标签更新，保存的日记和原始照片可在刷新后继续读取。

验证了房间设微光后，依次进入录音机、日记、返回房间和刷新，亮度设置一直保持。1440px、390px、320px 视口在关灯后仍可打开台灯、选择物件并编辑日记。420px 高度用于模拟键盘占位，音乐标签与日期和正文保持分离。减少动态效果模式取消灯光变化动画。TypeScript 与生产构建通过。

截图为 `outputs/previews/diary-music-playing.png`、`diary-music-mobile.png`、`room-light-normal.png` 和 `room-light-dim.png`。手机测试使用浏览器视口模拟，真实软键盘尚未实机验证。
