# AWOP-05-10-R12: 初めて使う人が順に操作できるRunner導入ページにする

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：利用者の「チュートリアルなので初めてシステムを使う人ばかり。誰でもわかるUIと文言に」依頼、requirements/05-local-runner.md 8.1・8.2
- 依存：AWOP-05-10-R11（DONE）
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base：develop `ba687ac`と同BranchのR11受入済み未Commit差分

## 目的・対象

初めてAWOPを使う人が、専門用語を知らなくても上から順に操作できる導入ページにする。利用者から順次提示された目的に従い、2列のZ順配置を縦1列へ変更する。既存の4手順と実操作を対応付け、各段階で何を開き、何を入力し、どこで確認するかを短く具体的に書く。R11で削除した実装上の補足や重複した注意セクションは戻さない。

### UI

- すべての画面幅で1→2→3→4を上から下へ並べる。横並びのカードをなくす。
- 既存のol／liと番号、h2、focus、折返しを維持する。表示順とkeyboard読み順を一致させる。
- ページ幅は文章を読みやすい幅へ絞り、広い画面で1列のカードを不必要に横へ広げない。既存テーマ・余白・色を使用する。
- 同じ手順内に説明と対応ボタンを置く。操作を別の枠へまとめ直さない。

### 文言

- 冒頭で「Runnerは、このMacをAWOPにつなぐためのアプリです。」と役割を短く説明し、「上から順に進めてください」と案内する。全体で4手順であることが分かるようにする。
- 手順1「アプリをダウンロードする」：このカードの「Runnerをダウンロード」ボタンを選ぶ。対応環境は「Mac（Apple Silicon／Mシリーズ）、macOS 26.x」の意味が分かる一か所の短い表示にする。既存PolicyのOS条件を保持し、Intel Macを対応済みにしない。
- 手順2「アプリをMacに入れて開く」：ダウンロードしたファイルを開く→表示された「AWOP Runner.app」のアイコンを「Applications（アプリケーション）」へドラッグして移す→Macの「アプリケーション」フォルダからAWOP Runnerを開く、という具体的な操作を短い文や箇条書きで示す。「DMG」とだけ呼んで理解を要求しない。TerminalやNode.jsの補足は不要。
- 手順3「アプリをAWOPにつなぐ」：このカードの「登録コードを発行」を選ぶ。下に表示された接続先をアプリの「Server URL」欄へ、登録コードを「Pairing code」欄へ入力する。アプリの実在する「Install and connect」ボタンを選ぶ。この英語ラベルには短い日本語の意味を添えてよいが、日本語ラベルのボタンがアプリに実在するように案内しない。
- 発行結果のラベルは「接続先（Server URL）」「登録コード」「有効期限」とする。接続先とコードは既存の実発行結果だけを表示し、固定URLや仮のコードを追加しない。10分・1回限り・再発行案内は同欄へ簡潔に残す。
- 手順4「接続できたか確認する」：アプリ側の操作を終えたら、このカードの「接続状況を更新」を選ぶ。その後「AWOPに戻る」から画面上部の自分の名前→「Runner」を開き、接続状態を確認する。既存メニューの実在する導線を使い、名称や位置を推測して作らない。
- 既存の更新ボタンを「接続状況を更新」、処理中を「接続状況を確認しています…」へ簡潔にする。APIは既存retryとreadのままとする。
- 手順4の読み取り結果が0台なら「登録されたRunnerはまだありません。アプリで接続を終えたら、もう一度『接続状況を更新』を選んでください。」程度の次の操作が分かる表示にする。1台以上なら登録されたRunnerの台数と、AWOPへ戻って状態を確認する案内を示す。登録済みの台数だけで「接続成功」と断定しない。OFFLINEやProject未接続の既存情報を接続済みへ読み替えない。
- Project Contextなしの案内は「プロジェクトを選ぶ」Linkからプロジェクトを開き、自分の名前→Runner→導入手順を見る、という戻り方が分かる日本語にする。操作できない理由を明示する。Contextなしでも4手順は読めるが、API呼出しやコード発行は行わない。

## Write Scope

- src/app/runner/setup/page.tsx
- src/app/runner/setup/RunnerSetupActions.tsx
- src/app/runner/setup/runner-setup.module.css
- tests/runner-setup/interaction.integration.test.ts

## 対象外

API・Protocol・認証／認可・CSRF・HTTPS検証・期限cleanup・二重発行防止の変更、Runner Native UI、配布物、依存追加、画像・フォント、clipboard機能、進捗保存、polling、自動接続、他画面の変更。

## 受け入れ条件

- [x] すべての画面幅で4手順が縦1列になり、番号と操作・DOM順が一致する
- [x] 初めての利用者がファイルを開く→アプリを移す→登録する→Webで確認する操作を追え、専門用語を説明なしで要求しない
- [x] 実在するアプリの英語入力欄とボタンを、日本語の説明から特定できる
- [x] Project未選択時の復帰導線、loading／error／disabled、対応環境、登録期限、失敗時の再試行を維持する
- [x] 0台の場合も次の操作を案内し、登録件数だけを接続成功として表示しない
- [x] 対象Lint、型検査、既存runner-setup Testと必要な否定系、diff checkが成功し、Coordinatorが差分とローカル表示を確認する

## 検証・実行条件

ui-ux-pro-max、awop-react-quality、awop-nextjs、choose-effective-testsと自然な日本語の指針を適用する。既存4件のinteraction Testを新ラベルに適応し、未登録（0台）の案内を既存ケースで確認するか必要なら同Fileに1件だけ追加する。読み順・responsiveはCSSと実表示で確認し、文言やCSSを写す大量のTestは追加しない。Typecheckと変更Path Lint、既存Testの再compileを行う。Routing境界は変えないため全体Build／全体Testは不要。

R11の受入済み3ファイル差分を保持して、その上で今回の修正を行う。製品コードはWorker、正式Ticket・Summaryと最終受入はCoordinator。WorkerはGit書込み、外部接続、実登録コード発行、配布物生成、Commit／Push／PR、Write Scope外変更を行わない。Coordinatorは可能な範囲で実画面を確認し、利用できない場合は未確認範囲を明示する。

## Coordinator受入確認

4対象Fileの実差分、型検査・Lint・再compileした既存Test 4件のEvidenceとdiff checkを確認した。ローカルWebへ反映し、Project Contextあり／なしでHTTP 200、4手順、Native操作案内、Context復帰案内を確認した。Chromeの実ページとAccessibility treeでも縦1列の表示・番号・見出し順を確認。狭い画面と全Keyboard操作は未確認で、CSSの1列固定・折返し・既存focus指定を照合した。実登録・接続は行っていない。
