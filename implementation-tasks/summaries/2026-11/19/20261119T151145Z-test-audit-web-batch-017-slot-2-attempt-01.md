# test-audit-web-batch-017 実行Summary

- Task: test-audit-web-batch-017
- Worker: slot-2
- Attempt: ff2024ed-b089-4c80-bdae-a65c320ed687
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:11:45.623Z

## 実行結果

読み取り専用の静的監査。対象は39件のtest宣言、ループ展開後48件の登録ケース。主分類はA:36、U:12、B/C/D/E/F:各0。実行状況と価値分類は重なり得るため別に扱い、未実行と確認できたケースはない。以下の行番号はすべて web/tests/project-maps/interaction.integration.test.ts。基準は指定された5583733c9cd364f7ea29028c2b09e6de6e3f7992で、提示された開始時状態は同じ短縮コミットを示すが、独立したGit検証はしていない。

## 変更Path

- なし

## 検証

- 静的読取: package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、対象テスト、関連テスト名・要件: 完了。テスト実行、外部接続、ファイル変更なし。CI実行結果および実ブラウザ動作は未検証。

## Findings

- 報告（未検証）: CI経路: web/package.json:16-17 はtestでtsconfig.test.jsonをコンパイル後、トップレベルのテストのみ実行し、checkはそれを含む。web/tsconfig.test.json:13はtests/**/*.tsをコンパイル対象に含む。web/.github/workflows/ci.yml:59-71はcheck成功後に追加コンパイルし、dist-test/tests配下の2階層目以降の*.test.jsをfindして実行する。対象は前段のコンパイル出力を通じて収集される設計であり、前段失敗やCI環境の問題はあり得るが、常に実行条件を満たさないというDの証拠ではない。実行結果は未確認。
- 報告（未検証）: Aは、対象ファイルおよび関連テストを静的に照合した範囲で、重要なフローや異なる障害条件を観測するケース。全リポジトリでの絶対的な唯一性は保証しない。Uは価値を否定するものではなく、重要性または代替との同一性を確定できなかったもの。B/Eには同一の入力境界・観測結果・故障を持つ具体的代替が必要で、確認できなかった。モックとReact shimを使うため、実ブラウザ、実APIやサーバ認可の保証とは区別する。仕様根拠: spec/requirements/08-maps.md:76,134,146。
- 報告（未検証）: 121 U — confirmation checkbox: disabledからチェック後有効、確認文・不要文言、確認ハンドラ1回。現行の自動初期解析との関係と、このコンポーネント単体の価値は要確認。
- 報告（未検証）: 154 A — StartDialog: Tab/Shift+Tabで末尾・先頭のfocus循環とpreventDefaultを確認。
- 報告（未検証）: 196 U — Draft review: input/textareaと保存ボタンなし、確定ハンドラ1回。web/tests/project-maps/render.integration.test.ts:408にも表示検査があるが、ハンドラ検査まで同一とは未確認。
- 報告（未検証）: 330 A — VIEWER: Repository切替の対象指定・表示とAdmin条件取得なし、開始不可を確認。UI制御でありサーバ認可テストではない。
- 報告（未検証）: 358 A — VIEWERの手動更新: 選択Repository維持、最新Map日時、busy、表示とAdmin限定読取なしを確認。
- 報告（未検証）: 415 A — Repository/Runner条件の逆順応答を無視し、最新選択を確認ダイアログとPOSTに結び付ける。
- 報告（未検証）: 462 A — 条件の再試行成功後に先行取得が失敗しても開始可能状態を維持するstale guard。
- 報告（未検証）: 481 A — 対象変更直後と取得失敗後の古い確認をPOST拒否し、失敗表示と条件再取得後の回復を検査。
- 報告（未検証）: 523 A — 選択RepositoryがACCESS_DENIEDになった場合、既定画面への再取得・選択復旧と通知を確認。
- 報告（未検証）: 544 U — 候補ゼロの表示とRunner未選択の表示・開始抑止・POSTなしを1ケースで確認。これら表示分岐の固有性は未確定。
- 報告（未検証）: 566 A — POST中の確認表示とbusy、STATE_CONFLICT後の確認破棄・条件再取得・POST内容を確認。
- 報告（未検証）: 613 A — 5秒境界のpoll、対象変更後の遅延応答拒否、終了時のtimer停止とPOSTなし。
- 報告（未検証）: 648 A — 進捗読取失敗時の鮮度警告、復旧、期限切れ表示、modal中の継続取得と閉鎖後の停止。
- 報告（未検証）: 683 A — Draft-ready時に対象ページを一度自動取得し、modalを閉じ、到着したdraftを表示しmutationなし。
- 報告（未検証）: 715 A — Draft自動読取失敗でエラー表示、自動再試行抑止、明示更新での復旧とPOSTなし。
- 報告（未検証）: 740 A ×3 — failAt=[null, SUBMIT, CONFIRM]。順に成功時はSUBMIT version 0→CONFIRM version 1、SUBMIT失敗は後続停止、CONFIRM失敗は2操作まで。reason nullとcontent維持も検査。実APIの原子性ではなくUIの呼出順・停止条件。
- 報告（未検証）: 780 A ×3 — role=[PROJECT_ADMIN, MEMBER, VIEWER]。他人の未提出Draftへの直接確認ハンドラ呼出でもdraft取得が起きないことを確認。サーバ認可の代替ではない。
- 報告（未検証）: 820 A — Repository deep linkがMapと分析条件の対象となり、更新後も対象を維持する。
- 報告（未検証）: 851 U — Draft reviewで入場時にeditor表示、分析modalなし・POSTなし。静的表示系との重複や重要度は未確定。
- 報告（未検証）: 862 U — Draft詳細取得エラーを表示し分析modalやPOSTを起こさない。表示分岐の固有性は未確定。
- 報告（未検証）: 873 A — 切替先のDraft-readyページ取得待ち中と完了後にmodalを出さず、対象RepositoryのDraftを表示する。
- 報告（未検証）: 891 U — 登録済みMapでもINITIAL_ANALYSIS時にmodal表示、POSTなし。進捗表示系の代替範囲は未確定。
- 報告（未検証）: 901 A — 未登録Repositoryで自動modal、閉じた状態を更新後も保持し、手動で再表示、POSTなし。
- 報告（未検証）: 920 A — RepositoryのMap読取逆順で古い未登録結果を拒否し、現選択とmodalなしを維持。
- 報告（未検証）: 938 U — 登録済みから未登録Repositoryへの切替後にmodal表示しPOSTなし。既存ケースとの実質重複は未確定。
- 報告（未検証）: 950 U — 初回Map読取待機中と失敗後にmodalを開かずPOSTなし。エラー表示そのものは検査せず、固有性は未確定。
- 報告（未検証）: 960 A — 再分析modalから確認へ移り、キャンセルで元modal復帰、背景inertとPOSTなしを確認。
- 報告（未検証）: 974 A ×2 — role=[VIEWER, MEMBER]。未登録進捗modalを表示しつつ開始不能、Admin条件読取・POSTなし。サーバ認可の代替ではない。
- 報告（未検証）: 983 A — 初期分析modalのTab双方向トラップ、Escape閉鎖、再表示時のfocus、閉鎖時のtrigger復帰とPOSTなし。
- 報告（未検証）: 1011 U — 初回読取成功後に未登録modalを開き、内側クリックで維持、背景クリックで閉鎖、POSTなし。独立した必須契約かは未確定。
- 報告（未検証）: 1026 U — 登録済みMapの3タブ[リポジトリ構成, コードグラフ, 変更履歴]各々で再分析表示・初期分析非表示、modal開閉とPOSTなし。タブごとの操作は同一登録ケース内の反復。重要性・代替の同一性は未確定。
- 報告（未検証）: 1045 A — Code Graphからの再分析意図codeGraphRefresh=trueが条件取得、確認、POSTまで維持される。
- 報告（未検証）: 1071 A — Runnerのprofile変更通知とpollによる停止・復旧・offlineを反映し、古い確認からのPOSTを防止。
- 報告（未検証）: 1104 U — Runner状態取得不能の表示、開始抑止とPOSTなし。類似の失敗状態との同一性・固有性は未確定。
- 報告（未検証）: 1114 U — Code Graphのimport/call切替、対応SVG labelと未解決数表示。表示切替の重要性・代替の同一性は未確定。
- 報告（未検証）: 1136 A ×2 — role=[MEMBER, VIEWER]。5秒poll、鮮度警告、modal閉鎖維持、旧Repository世代の拒否、対象変更・終了時停止、POST/draft読取なし。
- 報告（未検証）: 1183 A ×2 — role=[MEMBER, VIEWER]。各登録ケース内でalreadyDisplayed=[false,true]を順に実行し、Draft-ready時の一度だけの取得または既存Draft維持、modal閉鎖、POSTなしを検査。内側ループは別test登録ではない。
- 報告（未検証）: 1214 A ×2 — role=[MEMBER, VIEWER]。各登録ケース内でselected=[false,true]を反復し、未選択または選択済み非アクティブRepositoryでpollなしを確認。内側ループは別test登録ではない。
- 報告（未検証）: 1233 A ×2 — role=[MEMBER, VIEWER]。読取失敗時に直前の進捗と警告を表示し、その後のterminal failure表示とpoll停止、POSTなしを検査。

## Follow-up

- Uの12ケースは、現行仕様・利用経路と関連テストを追加照合し、同一の入力境界・結果・故障を確認してから分類を確定する。
