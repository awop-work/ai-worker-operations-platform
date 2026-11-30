# test-case-audit2-web-dashboard-render 実行Summary

- Task: test-case-audit2-web-dashboard-render
- Worker: slot-3
- Attempt: c51fa1df-9910-45c2-9c69-2b4d23444ae0
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-18T17:05:44.839Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a を確認し、指定された57宣言を各1回報告した。52宣言は残すと判断し、5宣言は近接ケースとの具体的な代替照合が不足しているため未判定とした。削除可能と判断した宣言はない。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEAD は指定コミットと一致。表示された作業ツリー差分はなし。
- 静的照合: 対象テスト本体、関連する Web 実装と仕様の該当箇所を読み取り専用で確認。隔離環境を準備していないためテストは実行していない。
- CASE|tests/project-dashboard/render.integration.test.tsx|169|残す|見出しに空白を含む場合の aria-labelledby と ID の不一致は支援技術によるセクション識別を損なう|src/app/project-dashboard/project-dashboard.tsx:366: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|192|残す|未連携かつ設定権限ありの場合の案内と、連携済み・権限なしの場合の非表示を検証する|src/app/project-dashboard/project-dashboard.tsx:985: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|288|残す|Task一覧の表示、作成導線、長い識別子を含む詳細リンクが壊れると一覧から作業に移れない|src/app/project-dashboard/project-dashboard.tsx:1049; requirements/09-interface-and-artifacts.md:48: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|337|残す|本人担当のみの概要と全Task一覧の区別が壊れると他人のTaskを本人の担当として表示する|src/app/project-dashboard/project-dashboard.tsx:773; requirements/09-interface-and-artifacts.md:48: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|361|残す|本人情報取得失敗時に担当Taskを表示しないことを検証する。誤表示は担当者の判断を誤らせる|src/app/project-dashboard/project-dashboard.tsx:773; requirements/09-interface-and-artifacts.md:48: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|376|残す|役割別に操作可否を表示する経路で、禁止操作が表示されると利用者を誤誘導する。認可自体はサーバーの責務|src/app/project-dashboard/project-dashboard.tsx:1758; requirements/02-project-access.md:75: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|400|残す|確定した概要の表示と概要欠落時の空状態を検証する。推測表示はTaskの目的を誤認させる|src/app/project-dashboard/project-dashboard.tsx:1965; requirements/09-interface-and-artifacts.md:73: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|414|残す|操作情報がなく未割当の待機Taskで、安全な着手可否と解除条件を表示する|src/app/project-dashboard/project-dashboard.tsx:1815; requirements/09-interface-and-artifacts.md:73: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|433|未判定|Human Gate種別が確認内容として重複表示される経路を検証しているが、重複を防ぐ他の表示テストとの具体的な代替照合が不足|src/app/project-dashboard/project-dashboard.tsx:1923; requirements/09-interface-and-artifacts.md:73: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|451|残す|依存Taskへのリンクと存在しない外部リンクの抑止が壊れると、解除条件を追跡できない、または架空の成果物へ誘導される|src/app/project-dashboard/project-dashboard.tsx:1782; requirements/09-interface-and-artifacts.md:75: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|463|残す|Task取得失敗時のエラーと再読み込み導線が壊れると利用者は失敗を認識・復帰できない|src/app/project-dashboard/project-dashboard.tsx:351; src/app/project-dashboard/project-dashboard.tsx:2152: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|471|残す|サーバーが返したDraft PRだけをリンクする。欠落時の架空リンク生成を防ぐ|src/app/project-dashboard/project-dashboard.tsx:1160; requirements/09-interface-and-artifacts.md:75: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|488|未判定|詳細・進行情報・コメントの順序と判断ダイアログ導線を検証しているが、各観測の代替テストとの照合が不足|src/app/project-dashboard/project-dashboard.tsx:1965; requirements/09-interface-and-artifacts.md:73: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|505|残す|コメント履歴、表示名、長文の安全な表示が壊れると履歴を読めない、または内部識別子を露出する|src/app/task-comments/TaskComments.tsx:1; requirements/09-interface-and-artifacts.md:69: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|541|残す|コメントがないTaskで空状態と投稿欄が表示されなければ、利用者は投稿可能なことを認識できない|src/app/task-comments/TaskComments.tsx:1; requirements/09-interface-and-artifacts.md:69: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|548|未判定|空のDashboardとTask Detailの案内・不要表示をまとめて検証しているが、個々の表示について近接ケースが代替できるか未照合|src/app/project-dashboard/project-dashboard.tsx:362; tests/project-dashboard/render.integration.test.tsx:541: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|586|残す|コメント取得のみが失敗した場合にTask本体を維持し、コメントの再読み込みと投稿欄を示す|src/app/task-comments/TaskComments.tsx:1; requirements/09-interface-and-artifacts.md:69: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|597|残す|複数状態、再接続待ち、Cancel Reviewで再開不可の理由を表示する。誤表示は再開条件の判断を妨げる|src/app/project-dashboard/project-dashboard.tsx:1815; requirements/09-interface-and-artifacts.md:67: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|650|残す|CLI判断待ちとRunner再接続待ちの解除主体・手順を利用者向けに表示する|src/app/project-dashboard/project-dashboard.tsx:1889; requirements/09-interface-and-artifacts.md:67: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|700|残す|古いCLIセッションの置換と配信失敗の回復条件が表示されないと待機解除の方法が分からない|src/app/project-dashboard/project-dashboard.tsx:1889; requirements/09-interface-and-artifacts.md:67: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|734|残す|本人担当Taskの状態件数、詳細リンク、判断情報が欠けると実行判断や詳細遷移ができない|src/app/project-dashboard/project-dashboard.tsx:444; requirements/09-interface-and-artifacts.md:48: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|786|未判定|単一状態レーンの展開と表示重複を検証するが、同じ利用者影響をカバーする近接テストとの具体的な代替照合が不足|src/app/project-dashboard/project-dashboard.tsx:444; tests/project-dashboard/render.integration.test.tsx:734: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|817|残す|競合・待機・操作不可の判断情報があるTaskで理由や解除条件を提示する|src/app/project-dashboard/project-dashboard.tsx:488; requirements/09-interface-and-artifacts.md:67: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|855|残す|Task一覧の公開カードと詳細画面への導線を検証し、一覧に判断情報を混ぜる回帰を検出する|src/app/project-dashboard/project-dashboard.tsx:417; src/app/project-dashboard/project-dashboard.tsx:1049: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|894|残す|概要の件数と鮮度がボードより先に表示されなければ現在の状況を把握しにくい|src/app/project-dashboard/project-dashboard.tsx:702; src/app/project-dashboard/project-dashboard.tsx:916: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|925|残す|本人の承認待ちを優先表示し完了済みを混ぜない。誤表示は対応待ちの判断を誤らせる|src/app/project-dashboard/project-dashboard.tsx:732; requirements/09-interface-and-artifacts.md:57: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|948|残す|他人担当または未割当Gateだけのとき本人向け件数が0になることを検証する|src/app/project-dashboard/project-dashboard.tsx:732; tests/project-dashboard/render.integration.test.tsx:1270: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|959|残す|Gateの保存タイトルが内部種別の場合、対応Task名と承認画面への識別可能なリンクを表示する|src/app/project-dashboard/project-dashboard.tsx:732; requirements/09-interface-and-artifacts.md:73: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|975|未判定|MapとEvidenceの安全なメタデータ表示を検証するが、対象フィールドごとの製品経路と近接テストの代替範囲の照合が不足|tests/project-dashboard/render.integration.test.tsx:975; src/app/project-dashboard/project-dashboard.tsx:488: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1021|残す|保存済みMapがなくても有効なRepositoryを各役割で一覧し、選択したRepositoryへ遷移する|src/app/project-dashboard/project-dashboard.tsx:829; requirements/09-interface-and-artifacts.md:95: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1045|残す|Repositoryの空・権限拒否・取得失敗を区別し、利用できない項目を露出しない|src/app/project-dashboard/project-dashboard.tsx:829; src/app/project-dashboard/project-dashboard.tsx:858: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1061|残す|閲覧不可Artifactが混在する場合、閲覧可能な項目のみ表示する。混入すると非表示対象の情報が画面に出る|src/app/project-dashboard/project-dashboard.tsx:1984: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1080|残す|Artifact配列が空ではあるが全件閲覧不可の場合、latestへの誤ったフォールバックを防ぐ|src/app/project-dashboard/project-dashboard.tsx:1984; tests/project-dashboard/render.integration.test.tsx:1097: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1097|残す|Artifact配列が空で閲覧可能なlatestがある場合に表示する。1080とはフォールバック条件が異なる|src/app/project-dashboard/project-dashboard.tsx:1984; tests/project-dashboard/render.integration.test.tsx:1080: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1114|残す|統合対象と必須Evidenceを表示しMap承認と区別する。混同すると異なる判断を行うおそれがある|src/app/project-dashboard/project-dashboard.tsx:1521; requirements/09-interface-and-artifacts.md:75: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1156|残す|統合確認失敗時に利用者向け理由を示し、内部コードを表示しない|src/app/project-dashboard/project-dashboard.tsx:1483; src/app/project-dashboard/project-dashboard.tsx:1521: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1163|残す|Assignee以外に統合確認入力・開始操作を表示しない。画面上の誤誘導を防ぐ|src/app/project-dashboard/project-dashboard.tsx:1511; requirements/09-interface-and-artifacts.md:50: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1172|残す|対象Change Set、理由、Evidenceと選択肢を表示する。判断対象や根拠が欠けると承認を適切に判断できない|src/app/project-dashboard/project-dashboard.tsx:1275; requirements/09-interface-and-artifacts.md:75: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1203|残す|全一致で承認不要のMap変更を承認対象として表示しない|src/app/project-dashboard/project-dashboard.tsx:1307; tests/project-dashboard/render.integration.test.tsx:1172: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1212|残す|キャンセル後処理失敗時に安全な情報と復旧操作を表示する。失敗を認識できなければ復旧できない|src/app/project-dashboard/project-dashboard.tsx:1815; tests/project-dashboard/render.integration.test.tsx:1238: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1238|残す|失敗以外の後処理状態を失敗と誤表示しない。1212の失敗状態とは逆の条件|src/app/project-dashboard/project-dashboard.tsx:1815; tests/project-dashboard/render.integration.test.tsx:1212: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1252|残す|異なるProjectのTaskが返された場合に内容表示を止める。誤ったProject文脈でTaskを表示しない|src/app/project-dashboard/project-dashboard.tsx:2106: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1262|残す|Task取得中に名前付きbusy状態を示し、未取得データを表示しない|src/app/project-dashboard/project-dashboard.tsx:347; src/app/project-dashboard/project-dashboard.tsx:2151: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1270|残す|管理権限者には未割当OPEN Gateを表示し、他の役割には表示しない|src/app/project-dashboard/project-dashboard.tsx:732; requirements/09-interface-and-artifacts.md:50: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1429|残す|RETURNの必須情報が不足した場合、既定アダプターが送信前に拒否し書き込みを行わない|tests/project-dashboard/render.integration.test.tsx:1429; src/app/project-dashboard/project-dashboard.tsx:1965: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1469|残す|APPROVE・REJECT・RETURNの各判断で最新読取後に正しい本文を送る。順序や内容が壊れると古い判断や欠落した差し戻しを送る|tests/project-dashboard/render.integration.test.tsx:1469; src/app/project-dashboard/project-dashboard.tsx:1337: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1520|残す|Human Gate書き込み失敗時にダイアログを閉じずエラーを示す。失敗を成功と誤認させない|tests/project-dashboard/render.integration.test.tsx:1520; src/app/project-dashboard/project-dashboard.tsx:1337: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1567|残す|承認不要、別承認者、Gate情報やコールバック欠落時に操作を止めつつ入力を保持する|tests/project-dashboard/render.integration.test.tsx:1567; src/app/project-dashboard/project-dashboard.tsx:1318: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1601|残す|編集中・送信可能・根拠不足・終了済みの承認状態を区別し、不完全な判断を送らない|tests/project-dashboard/render.integration.test.tsx:1601; src/app/project-dashboard/project-dashboard.tsx:1318: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1640|残す|最新読取中にpropsや入力が変わっても送信開始時の判断内容とコールバックを使い、重複送信を防ぐ|tests/project-dashboard/render.integration.test.tsx:1640; src/app/project-dashboard/project-dashboard.tsx:1337: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1725|残す|最新読取でChange Set、版、承認者、状態などが変わった場合に書き込まない。古い対象への判断を防ぐ|tests/project-dashboard/render.integration.test.tsx:1725; src/app/project-dashboard/project-dashboard.tsx:1337: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1748|残す|最新読取不可または書き込み失敗後にRETURN入力を保持して再試行する。失敗時の入力消失を防ぐ|tests/project-dashboard/render.integration.test.tsx:1748; src/app/project-dashboard/project-dashboard.tsx:1337: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1814|残す|Project切替中に古い応答を無視し、戻ったProjectの最後の正常値を保持する。異なるProjectのTask混入を防ぐ|tests/project-dashboard/render.integration.test.tsx:1814; src/app/project-dashboard/project-dashboard.tsx:257: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1861|残す|Repository再取得失敗、loader交換、成功または明示再試行の間、最後の正常表示と失敗通知を適切に保持する|tests/project-dashboard/render.integration.test.tsx:1861; src/app/project-dashboard/project-dashboard.tsx:257; src/app/project-dashboard/project-dashboard.tsx:829: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1922|残す|最後の正常状態が権限拒否または空の場合も、再取得失敗をその状態と併記する。1861の項目ありの場合とは異なる|tests/project-dashboard/render.integration.test.tsx:1922; src/app/project-dashboard/project-dashboard.tsx:829: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1950|残す|Dashboard未取得中はRepositoryを読まず、無効化・破棄後の応答を反映しない。Project切替後の誤表示を防ぐ|tests/project-dashboard/render.integration.test.tsx:1950; src/app/project-dashboard/project-dashboard.tsx:278: 静的照合
- CASE|tests/project-dashboard/render.integration.test.tsx|1996|残す|本人情報の読込・失敗・無効IDを空や担当Taskより優先する。失敗を空と誤認したり古い担当Taskを表示したりしない|tests/project-dashboard/render.integration.test.tsx:1996; src/app/project-dashboard/project-dashboard.tsx:773; requirements/09-interface-and-artifacts.md:48: 静的照合

## Findings

- 報告（未検証）: 観測事実: 仕様はDashboardを本人担当Taskに限定し、本人識別不能時の誤表示を禁じている。公開Task一覧は別に維持する（requirements/09-interface-and-artifacts.md:48）。
- 報告（未検証）: 観測事実: 同仕様はTask Detailの確定情報、解除条件、コメント、実在する関連成果物への導線を規定している（requirements/09-interface-and-artifacts.md:69、73、75）。
- 報告（未検証）: 提案: 未判定の5宣言については、各assertionが検出する故障と近接テストの観測を対応付けたうえで、必要な検証を移してから削除可否を判断する。
- 報告（未検証）: 制約: この判定は静的照合であり、実ブラウザーや実APIでの動作確認、テスト実行の成功を示すものではない。

## Follow-up

- 433、488、548、786、975について、近接する表示・操作テストのassertionと製品経路を個別に照合し、代替可能性を判断する。
