# test-audit-web-interaction-uncertain-followup 実行Summary

- Task: test-audit-web-interaction-uncertain-followup
- Worker: slot-1
- Attempt: a19826cd-95ef-4b27-bed2-cc7cc95f9430
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T08:31:44.565Z

## 実行結果

読み取り専用の静的監査。対象には36のtest宣言があり、ループ展開後は44登録ケース。CIのnested test収集を確認した。Aは調査した候補に同じ入力・観測・故障検出が見つからない重要経路、Uは重複や価値を確定する証拠不足。Dは価値とは別の検出上の制約を表す。

## 変更Path

- なし

## 検証

- 静的確認: package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、対象および比較テスト、要件: 実行・ネットワーク・ファイル変更なし。登録数、CI選択、assertと入力境界をソースから確認。テスト結果や実ブラウザ挙動は未検証。

## Findings

- 報告（未検証）: 根拠と限界: spec/requirements/09-interface-and-artifacts.md:87-103 は自動初期解析、手動再分析、Draft、進捗、古い応答を規定し、spec/requirements/08-maps.md:74 はGraph切替を規定。Webテストは tests/project-dashboard/render-react-shim.ts:43-68,126-139 の模擬hookと手動ハンドラ呼出し、mock API、部分的なfake timerを使用する。実DOM、実ブラウザのフォーカス・イベント配送、HTTP接続、サーバ認可を証明しない。
- 報告（未検証）: CI: package.json:16-17 の npm test はコンパイル後 dist-test/tests/*.test.js の直下だけを実行し、対象nestedファイルを直接選ばない。一方 .github/workflows/ci.yml:59-71 は npm run check の後、tsconfig.test-render.jsonで追加コンパイルし find -mindepth 2 で nested .test.js を収集・実行する。tsconfig.test.json:13 は tests/**/*.ts を含むため、前段のコンパイル成功時に対象が生成される静的構成。実CIの完走・個別実行は未確認。
- 報告（未検証）: 以下の行番号は全て web/tests/project-maps/interaction.integration.test.ts。Aは検討した候補に対しての暫定的な固有性であり、全repository全環境での唯一性の証明ではない。B/E/Fの成立例は確認できず、削除・代替を推奨しない。
- 報告（未検証）: 121 A: checkbox未選択でdisabled、確認文ありAI利用量なし、選択後に有効化しhandler一回。再分析確認の明示操作であり、1045の親からの直接onConfirmはcheckbox境界を通らない。
- 報告（未検証）: 154 A: StartDialogにおける最後から先頭／先頭から最後のTab・Shift+TabでpreventDefaultとfocus先を検証。983は別の進捗modalなので同じdialogの故障を検出しない。実キーボード配送は未検証。
- 報告（未検証）: 196 U: DraftEditorにinput/textareaと保存ボタンがなく確認handlerが呼べる。render.integration.test.ts:408-415は同じ非表示を静的HTMLで観察するが、確認クリックのhandlerを観測せずBとは言えない。親経由の確認との等価性も未確立。
- 報告（未検証）: 330 A: VIEWERのRepository変更でgetPage(repository-2)、選択値、Admin条件未読、開始不能を確認。api.test.ts:395-414はclientのHTTP取得で、選択イベント後の画面状態を検出しない。
- 報告（未検証）: 358 A: VIEWERのrefreshでrepository-2維持、最新日時、loading disabled/aria-busy、条件未読および開始ボタンなしを確認。表示・busyの細部は混在し、role/tabIndex/titleの個別価値はU。
- 報告（未検証）: 415 A: repositoryとrunnerの選択変更を逆順解決し、要求3件、現在値、確認dialogのIDとrunner、POST inputを検証。1045は別入口のcodeGraphRefreshだけで逆順応答やID束縛を検証しない。
- 報告（未検証）: 462 U・D限定: 再取得成功後に初回promise reject、選択repository-1と開始可能を確認。415は遅延成功で、失敗は入力が異なる。ただしエラー表示の不存在を検証せず、retry成功値のrepository-2/runner-2も採用されたことを確認しないため、古い失敗の全影響を検出するとは言えない。
- 報告（未検証）: 481 A: 古い確認を選択変更前の次renderより前と取得失敗後に呼んでもPOSTなし、dialog閉鎖、disabled、エラー、再取得requestと選択肢・再有効化を確認。1071はRunner可用性変更であり対象変更・NOT_FOUND失敗とは違う。
- 報告（未検証）: 523 A: 選択先ACCESS_DENIED後、getPage(repository-2)とdefault再取得、repository-1選択と復帰メッセージを観測。APIのエラー変換テストはUIのfallbackを検出しない。
- 報告（未検証）: 544 U: 空候補時メッセージと開始不能、別harnessでrunner選択解除時のメッセージ・dialogなし・POSTなし。タイトルのdashboard条件未使用を直接観測しない。個別入力の同境界代替を未確認。
- 報告（未検証）: 566 A: POST保留中のdialog busyとrefresh disabled、STATE_CONFLICT後dialog閉鎖、開始不能、条件再取得数、POST内容を確認。成功後復帰やエラー文までは未検証。
- 報告（未検証）: 613 A: Admin側options pollingが4999msで増えず5000msで増加、対象切替後の遅延失敗状態を表示せず、unmount後停止、POSTなし。1136はMEMBER/VIEWERのgetMapで入力境界が異なる。
- 報告（未検証）: 648 A: failed read中に60秒超の警告、freshで消失、expired表示、modal中のread継続とclose後停止。render.integration.test.ts:326-335は純粋関数の時刻判定で再取得失敗・modal操作を観測しない。
- 報告（未検証）: 683 A: AdminのDRAFT_REVIEW pollingで対象pageを1回読みmodal閉鎖、応答Draft ID/contentをeditorへ渡し、後続再読とPOSTがない。1183はMEMBER/VIEWERのgetMap経由で別境界。
- 報告（未検証）: 715 A: Adminの自動Draft取得rejectでmodal閉鎖・エラー表示・自動再試行なし、手動refreshで2回目取得しeditor表示、POSTなし。683の成功入力とは異なる。
- 報告（未検証）: 740 failAt=null A: creatorの一操作でSUBMIT version 0、CONFIRM version 1、reason null、content不変・EDITなし。api.test.ts:379-392はwire payloadであり2操作を連結しない。
- 報告（未検証）: 740 failAt=SUBMIT A: SUBMIT version 0でconflict後CONFIRMしない、content不変・reason null。成功時と異なる停止故障を検出する。
- 報告（未検証）: 740 failAt=CONFIRM U・D限定: SUBMIT後CONFIRM version 1が送られ、content不変・reason null。ただしCONFIRM失敗の表示や回復、以降の状態を検証せず、成功caseと同じ呼出し列なので失敗処理回帰の検出は立証できない。
- 報告（未検証）: 780 role=PROJECT_ADMIN/MEMBER/VIEWER の3登録 U・D限定: foreign unsubmitted Draftのeditor onConfirmを直接呼びgetDraft回数0をassert。transitionDraftは呼ばれるとthrowするが、抑制・捕捉される可能性もあり明示call countはない。各roleのUI表示やサーバ認可は未検証で、role間の等価性も未確立。
- 報告（未検証）: 820 A: initialRepositoryId=repository-2でpageとoptionsの選択入力、画面選択値、refresh後も同じpage対象を確認。330は既存画面でのユーザー切替でdeep-link入力と異なる。
- 報告（未検証）: 851 U: 初期Draft表示でmodalなし、editorあり、POSTなし。render.integration.test.ts:357-404は進捗からDraftへの遷移で初期入力が異なり、Bとは言えない。
- 報告（未検証）: 862 A: 初期Draft詳細UNAVAILABLEの画面エラー、modalなし、POSTなし。715はpoll後の取得rejectとretryで入口が異なる。
- 報告（未検証）: 873 A: repository-2選択後、read保留中とDraft到着後にmodalなし、repository-2 Draft表示、POSTなし。851は初期表示で非同期切替を通らない。
- 報告（未検証）: 891 A: 登録MapがあってもINITIAL_ANALYSISでprogress modalあり、POSTなし。render.integration.test.ts:500-509の入力はcodeGraph空で、登録済Mapとの組合せは検出しない。
- 報告（未検証）: 901 A: 未登録Mapのentryでmodalを開きPOSTせず、close後のrefreshでも閉じたまま、明示操作で再表示。render.integration.test.ts:357-404は進行中のtimer更新でrefreshクリックを扱わない。
- 報告（未検証）: 920 A: repository-2の未登録結果よりrepository-1の登録結果を先に受信し、遅い結果でmodalが開かず選択も変わらない、POSTなし。415はoptions応答でありpage境界が違う。
- 報告（未検証）: 938 A: 登録Mapから未登録repository-2に切替、読込後modal表示・POSTなし。901は初期entryで、切替時自動表示の故障を検出しない。
- 報告（未検証）: 950 U・D限定: 初回page保留とreject後にmodalなし、POSTなし。エラーメッセージ・retry・要求対象は検証しない。1011の成功応答、render.integration.test.ts:238の静的エラー表示はいずれも同じ失敗時動作全体ではない。
- 報告（未検証）: 960 A: 再分析modal表示と背景inert、確認dialogへの切替、cancelで元modal復帰、POSTなし。121は確認子component内部でmodal間handoffを扱わない。
- 報告（未検証）: 974 role=VIEWER/MEMBER の2登録 U: 未登録画面にmodalがあり開始不能、mock条件読取0、POST0。render.integration.test.ts:500-509はrole別静的HTMLの禁止文言を検証するがAPI読取と同一観測ではない。サーバ側の認可は未証明。
- 報告（未検証）: 983 A: 進捗modalでTab循環のpreventDefaultとfocus、Escape閉鎖、再表示で初期focus、次のEscapeでtrigger focus、POSTなし。154は別dialog、render.integration.test.ts:357はfocusを検証しない。
- 報告（未検証）: 1011 A: 初回Map保留中はmodalなし、未登録応答で表示、内側mouseDownでは維持、backdrop自身では閉鎖、POSTなし。938は選択後の応答でbackdropを扱わない。
- 報告（未検証）: 1026 A: 登録Mapの3タブそれぞれ初期分析ボタンなし・再分析ボタン1個、再分析modal表示とclose、POSTなし。1045はCode Graphタブだけを通る。
- 報告（未検証）: 1045 U: Code Graphタブの再分析でoptions選択codeGraphRefresh=true、確認propとPOSTの同flagを検証。415も同じflagをPOSTで検証するが別のrepository選択・入口であり、1045固有のタブ入口が同じ故障を検出するか未確定。
- 報告（未検証）: 1071 A: availability変更イベントで確認破棄・PAUSED表示・開始不能、5秒pollでAVAILABLE時に再有効、さらにOFFLINEで保持した旧確認からPOSTされない。api.test.ts:337-349は取得値変換だけでイベント・既存確認の無効化を扱わない。
- 報告（未検証）: 1104 A: optionsのrunnerAvailability=nullで状態不明表示・開始不能・POSTなし。api.test.ts:337-349はnullへのAPI変換を検証するがUI表示とdisabledは検証しない。
- 報告（未検証）: 1114 A: CodeGraphにimportとcall関係を渡し、import SVGと未解決2件表示からクリックでcall SVGへ切替。render.integration.test.ts:417-425はimport表示のみでクリック後のcall表示を検出しない。タイトルと異なりPOST mockはなく、分析未開始は直接検証しない。
- 報告（未検証）: 1136 role=MEMBER/VIEWER の2登録 A: progress表示、開始不能、4999/5000msでgetMap対象、60秒超警告、閉鎖維持、対象切替時の遅延FAILED非表示、inactive/unmount後poll停止、POSTとDraft読取なし。613はAdmin options pollingで同一API入力ではない。
- 報告（未検証）: 1183 role=MEMBER/VIEWER の2登録 A: 各test内 alreadyDisplayed=false/true を反復。ready時modal閉鎖、Draft未表示ならpage取得1回、表示済みなら0回、同一Draft保持、以降再取得とPOSTなし。683はAdmin側options経由で、既表示Draft保護も検証しない。
- 報告（未検証）: 1214 role=MEMBER/VIEWER の2登録 A: 各test内 selected=false/true を反復し、選択なし、または選択ありterminal FAILEDの両入力で15秒間getMap読取0。1136の停止は異なる遷移後の状態。modalが実際に開いていることはassertしていないためタイトルのその部分はD限定。
- 報告（未検証）: 1233 role=MEMBER/VIEWER の2登録 A: getMap reject後に警告と最後の解析中表示を保持し、次にFAILEDで理由表示・警告消去、その後poll停止・POSTなし。648はAdmin options・expired、異なる入力と観測。

## Follow-up

- Uを解消するには、同一入力境界・同一観測・同一故障を検出する他テストを特定し、特に740 CONFIRM失敗、780各role、462、950の失敗時観測を確認する。
- 実ブラウザのfocus・disabled動作、およびControl Planeの認可はそれぞれ実境界の別検証が必要。
