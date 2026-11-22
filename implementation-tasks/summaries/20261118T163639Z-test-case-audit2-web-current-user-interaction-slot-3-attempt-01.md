# test-case-audit2-web-current-user-interaction 実行Summary

- Task: test-case-audit2-web-current-user-interaction
- Worker: slot-3
- Attempt: 99bb21ad-bf1a-41c9-9d66-b43f95249507
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:36:39.770Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定42宣言を照合し、いずれも残すと判定した。各宣言は、近接するケースだけでは確認できない利用者への影響または失敗経路を検証している。パラメータ化された宣言は指定行単位で数えた。読み取り専用調査のためテストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/current-user/interaction.integration.test.ts|189|残す|メニューを開いてEscapeで閉じる際、フォーカスが戻らないとキーボード利用者が操作位置を失う。render側の初期非表示確認とは異なる。|src/app/current-user/CurrentUser.tsx:154、src/app/current-user/CurrentUser.tsx:198、tests/current-user/render.integration.test.ts:118: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|246|残す|ログアウトのCSRF失敗後に閉じたり成功扱いしたりすると、利用者が失敗に気付けず再試行できない。|src/app/current-user/CurrentUserMenu.tsx:198、tests/current-user/interaction.integration.test.ts:267: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|285|残す|Runnerを開く前の不要な取得、開閉不能、対象Projectの導入リンク欠落を検出する。render側の初期状態だけでは開いた後を確認できない。|src/app/current-user/CurrentUserMenu.tsx:149、src/app/current-user/CurrentUserMenu.tsx:250、tests/current-user/render.integration.test.ts:132: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|348|残す|Runner情報の取得が保留中でも導入手順に進めなければ、接続問題を自分で解決できない。388行は失敗後の再取得経路。|src/app/current-user/CurrentUserMenu.tsx:106、tests/current-user/interaction.integration.test.ts:372、tests/current-user/interaction.integration.test.ts:388: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|388|残す|取得失敗後の再試行で案内リンクや読み込み状態が失われると復旧手順に進めない。348行は初回保留のみ。|src/app/current-user/CurrentUserMenu.tsx:106、tests/current-user/interaction.integration.test.ts:419、tests/current-user/interaction.integration.test.ts:348: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|443|残す|ProjectとRunnerのサブメニュー切替および矢印・Escape操作が壊れると、キーボード利用者が意図したパネルへ移動・復帰できない。|src/app/current-user/CurrentUserMenu.tsx:154、src/app/current-user/CurrentUserMenu.tsx:159、tests/current-user/interaction.integration.test.ts:473: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|509|残す|登録削除の確認・キャンセル時に対象や影響が不明、またはキャンセルで削除が送信されると誤操作につながる。フォーカス復帰も確認する。|src/app/current-user/RunnerRegistrationRemoval.tsx:53、src/app/current-user/RunnerRegistrationRemoval.tsx:92、tests/current-user/interaction.integration.test.ts:524: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|550|残す|削除処理中の二重送信や開閉後の状態喪失、成功後に旧Runnerが残る故障を確認する。509行のキャンセルとは異なる。|src/app/current-user/RunnerRegistrationRemoval.tsx:64、src/app/current-user/CurrentUserMenu.tsx:189、tests/current-user/interaction.integration.test.ts:576: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|616|残す|認証・CSRF・不存在・障害・例外で削除が失敗した場合、失敗理由と再試行を維持し内部詳細を表示しない。550行は成功経路。|src/app/current-user/RunnerRegistrationRemoval.tsx:11、src/app/current-user/RunnerRegistrationRemoval.tsx:64、tests/current-user/interaction.integration.test.ts:609: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|658|残す|複数Runnerの一つを削除した際、他のRunnerまで一覧から消えると利用者が残存登録を確認できない。550行は単一Runnerの空状態。|src/app/current-user/CurrentUserMenu.tsx:87、src/app/current-user/CurrentUserMenu.tsx:189、tests/current-user/interaction.integration.test.ts:658: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|695|残す|削除応答がAPI差替え後やアンマウント後に届くと、現在の一覧を誤更新するおそれがある。|src/app/current-user/RunnerRegistrationRemoval.tsx:38、src/app/current-user/RunnerRegistrationRemoval.tsx:45、tests/current-user/interaction.integration.test.ts:695: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|750|残す|取得した受付状態ごとの表示と可能な操作が食い違うと、未設定Runnerへの操作や誤った稼働判断につながる。1011行はメニュー経由の単一状態を確認する。|src/app/current-user/RunnerAvailabilityControl.tsx:27、src/app/current-user/RunnerAvailabilityControl.tsx:226、tests/current-user/interaction.integration.test.ts:743、tests/current-user/interaction.integration.test.ts:1011: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|765|残す|ポーリング中に一時停止し、古い読取の成功・失敗が後着すると停止結果を上書きしたり不要なエラーを表示したりする。|src/app/current-user/RunnerAvailabilityControl.tsx:109、src/app/current-user/RunnerAvailabilityControl.tsx:155、tests/current-user/interaction.integration.test.ts:792: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|820|残す|再開時に取得済みversionを使わない、操作を重複送信する、準備未完了を利用可能と表示する故障を確認する。|src/app/current-user/RunnerAvailabilityControl.tsx:187、tests/current-user/interaction.integration.test.ts:820、tests/current-user/interaction.integration.test.ts:842: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|850|残す|更新が409になったとき最新状態を取得せず自動再送すると、利用者が確認していない状態変更が起こり得る。|src/app/current-user/RunnerAvailabilityControl.tsx:202、tests/current-user/interaction.integration.test.ts:850: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|873|残す|受付状態変更が例外で失敗した際、内部詳細を露出せず明示的に再試行できる必要がある。949行は構造化された拒否応答を扱う。|src/app/current-user/RunnerAvailabilityControl.tsx:219、tests/current-user/interaction.integration.test.ts:872、tests/current-user/interaction.integration.test.ts:949: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|894|残す|削除保留中に再描画前の古いコールバックから停止や更新を送ると、同一Runnerの操作が競合する。|src/app/current-user/RunnerAvailabilityControl.tsx:155、src/app/current-user/RunnerAvailabilityControl.tsx:240、tests/current-user/interaction.integration.test.ts:909: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|921|残す|変更要求中にProject・Runnerが切り替わり旧応答が届くと、別対象に古い停止状態を表示する。992行は読取応答の遅延。|src/app/current-user/RunnerAvailabilityControl.tsx:75、src/app/current-user/RunnerAvailabilityControl.tsx:197、tests/current-user/interaction.integration.test.ts:992: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|949|残す|認証・権限・CSRF・不存在・不正要求の拒否で回復方法や操作可能性が誤ると、利用者が復旧できないか古い状態を操作する。|src/app/current-user/RunnerAvailabilityControl.tsx:14、src/app/current-user/RunnerAvailabilityControl.tsx:215、tests/current-user/interaction.integration.test.ts:942: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|968|残す|409後の再取得も失敗した際に古いversionを残すと、古い前提で再操作される。850行は再取得成功。|src/app/current-user/RunnerAvailabilityControl.tsx:202、tests/current-user/interaction.integration.test.ts:968、tests/current-user/interaction.integration.test.ts:850: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|992|残す|Runner差替え後に旧GETが完了すると、現在のRunnerに別Runnerの状態を表示し得る。921行は変更応答。|src/app/current-user/RunnerAvailabilityControl.tsx:75、src/app/current-user/RunnerAvailabilityControl.tsx:94、tests/current-user/interaction.integration.test.ts:921: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1011|残す|メニュー経由で一覧の古いAVAILABLEを優先すると、実際の受付状態を誤認する。750行の単体表示とは接続経路が異なる。|src/app/current-user/CurrentUserMenu.tsx:87、src/app/current-user/CurrentUserMenu.tsx:97、tests/current-user/interaction.integration.test.ts:750: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1033|残す|再開後の明示更新で最新の準備状態とversionが反映されなければ、誤った利用可能表示や古いversionによる操作につながる。|src/app/current-user/RunnerAvailabilityControl.tsx:167、src/app/current-user/RunnerAvailabilityControl.tsx:195、tests/current-user/interaction.integration.test.ts:1033: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1066|残す|明示更新が保留中に旧コールバックから再取得・停止・削除を実行できると操作が競合する。894行は削除を先に開始する逆方向。|src/app/current-user/RunnerAvailabilityControl.tsx:155、src/app/current-user/RunnerAvailabilityControl.tsx:167、tests/current-user/interaction.integration.test.ts:894: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1100|残す|明示更新が失敗しても古いversionが残ると、利用者が古い状態を基に操作する。968行は409後の再取得失敗。|src/app/current-user/RunnerAvailabilityControl.tsx:167、src/app/current-user/RunnerAvailabilityControl.tsx:179、tests/current-user/interaction.integration.test.ts:968: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1126|残す|同じRunner・APIのままProjectが切り替わった後、旧Projectの更新応答が新しい表示を上書きし得る。992行はRunner差替え。|src/app/current-user/RunnerAvailabilityControl.tsx:75、src/app/current-user/RunnerAvailabilityControl.tsx:177、tests/current-user/interaction.integration.test.ts:992: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1148|残す|409後の再取得が終わる前に操作ロックを解放すると、最新状態の確認前に別操作が送信される。850行は再取得完了後を確認する。|src/app/current-user/RunnerAvailabilityControl.tsx:202、src/app/current-user/RunnerAvailabilityControl.tsx:221、tests/current-user/interaction.integration.test.ts:850: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1200|残す|停止または更新の保留中にボタンがdisabledとなる際、成功・失敗後にフォーカスが失われるとキーボード操作を続けにくい。|src/app/current-user/RunnerAvailabilityControl.tsx:132、src/app/current-user/RunnerAvailabilityControl.tsx:143、tests/current-user/interaction.integration.test.ts:1198: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1229|残す|409後の再取得中にフォーカスが失われ、操作ボタン消失後の移動先もなければキーボード利用者が復帰できない。1200行は通常の成功・失敗。|src/app/current-user/RunnerAvailabilityControl.tsx:132、src/app/current-user/RunnerAvailabilityControl.tsx:202、tests/current-user/interaction.integration.test.ts:1200: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1255|残す|操作中に利用者がフォーカスを移す、対象が変わる、画面を離れる場合、遅い応答がフォーカスを奪うと現在の操作を妨げる。|src/app/current-user/RunnerAvailabilityControl.tsx:106、src/app/current-user/RunnerAvailabilityControl.tsx:132、tests/current-user/interaction.integration.test.ts:1254: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1284|残す|初回取得の一時的な競合・障害後に自動回復できなければ、利用者に不要な再操作を要求し状態を確認できない。1301行は再試行上限。|src/app/current-user/RunnerAvailabilityControl.tsx:80、tests/current-user/interaction.integration.test.ts:1283、tests/current-user/interaction.integration.test.ts:1301: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1301|残す|初回取得の継続障害で無制限に再試行したり、画面離脱後も要求を送り続けたりする故障を検出する。|src/app/current-user/RunnerAvailabilityControl.tsx:84、src/app/current-user/RunnerAvailabilityControl.tsx:106、tests/current-user/interaction.integration.test.ts:1301: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1320|残す|初回取得が認証失敗したときに再試行を続けるとログインし直すべき利用者に回復方法を速やかに示せない。1301行は一時障害。|src/app/current-user/RunnerAvailabilityControl.tsx:14、src/app/current-user/RunnerAvailabilityControl.tsx:82、tests/current-user/interaction.integration.test.ts:1301: 照合済み
- CASE|tests/current-user/interaction.integration.test.ts|1334|残す|初回取得で予期しない例外が発生した場合、内部詳細を表示せず再試行を繰り返さない。1320行は構造化された認証失敗。|src/app/current-user/RunnerAvailabilityControl.tsx:98、tests/current-user/interaction.integration.test.ts:1320、tests/current-user/interaction.integration.test.ts:1334: 照合済み
- CASE|tests/current-user/render.integration.test.ts|105|残す|利用者情報取得後に名前を表示できない、または不要なDTO情報が表示される故障を確認する。|src/app/current-user/CurrentUser.tsx:210、tests/current-user/render.integration.test.ts:105: 照合済み
- CASE|tests/current-user/render.integration.test.ts|118|残す|閉じたメニューの内容が非表示にならない、またはトリガーとパネルのアクセシビリティ上の対応が失われると、初期表示や支援技術での操作が壊れる。interaction 189行は開閉とフォーカスを確認する。|src/app/current-user/CurrentUser.tsx:230、tests/current-user/interaction.integration.test.ts:189、tests/current-user/render.integration.test.ts:126: 照合済み
- CASE|tests/current-user/render.integration.test.ts|132|残す|実際のメニュー構成でProject切替・Runner開閉・ログアウトが組み合わず、Runnerの初期非表示やパネル参照が壊れると操作できない。interaction 285行は開いた後を検証する。|src/app/current-user/CurrentUserMenu.tsx:217、src/app/current-user/CurrentUserMenu.tsx:238、tests/current-user/interaction.integration.test.ts:285: 照合済み
- CASE|tests/current-user/render.integration.test.ts|189|残す|メニューを開くまでProject切替がマウントされないと、ヘッダーに現在のProject名が届かない。118行はダミー内容の初期表示のみ。|src/app/project-switcher/ProjectSwitcher.tsx:259、tests/current-user/render.integration.test.ts:118、tests/current-user/render.integration.test.ts:205: 照合済み
- CASE|tests/current-user/render.integration.test.ts|210|残す|利用者情報の取得中・未認証・取得失敗を取り違えると、偽の名前や不適切な再試行を表示し復旧を妨げる。241行はログイン遷移の条件。|src/app/current-user/CurrentUser.tsx:96、src/app/current-user/CurrentUser.tsx:210、tests/current-user/render.integration.test.ts:241: 照合済み
- CASE|tests/current-user/render.integration.test.ts|241|残す|有効な未認証応答以外でもログイン遷移したり、画面離脱後の古い応答で遷移したりすると、作業中の画面から利用者を移動させる。294行は依存変更時の古い応答を検証する。|src/app/current-user/CurrentUser.tsx:49、src/app/current-user/CurrentUser.tsx:165、tests/current-user/render.integration.test.ts:294: 照合済み
- CASE|tests/current-user/render.integration.test.ts|294|残す|APIやコールバックの変更後に旧リクエストの未認証応答が届くと、現在の画面で不要なログイン遷移が起こり得る。241行の後着ケースはアンマウント後。|src/app/current-user/CurrentUser.tsx:49、src/app/current-user/CurrentUser.tsx:76、tests/current-user/render.integration.test.ts:273: 照合済み
- CASE|tests/current-user/render.integration.test.ts|327|残す|Project membership取得が失敗しても利用者領域とエラーが表示されなければ、利用者は現在のアカウントを確認できず失敗にも気付けない。|src/app/project-entry/project-entry.tsx:36、src/app/project-entry/project-entry.tsx:261、tests/current-user/render.integration.test.ts:327: 照合済み

## Findings

- 報告（未検証）: 仕様上、Runnerは各ユーザーが自分のアカウントへ登録し、削除時には利用を停止する必要がある（requirements/05-local-runner.md:30、requirements/05-local-runner.md:48）。
- 報告（未検証）: テストの多くはスタブAPIと独自のReactレンダリングハーネスを使うため、実ブラウザ、Control Planeとの実通信、サーバー認可の保証を単独では示さない。
- 報告（未検証）: 近接ケースとの比較に基づく判定であり、全リポジトリに代替テストが存在しないことを証明したものではない。

## Follow-up

- なし
