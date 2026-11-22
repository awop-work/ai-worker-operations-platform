# test-audit-web-batch-004 実行Summary

- Task: test-audit-web-batch-004
- Worker: slot-1
- Attempt: 5847c8cf-cedc-4588-8209-574575d49d8f
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:39:42.696Z

## 実行結果

静的監査: 34個のtest宣言が55ケースを登録する。一次分類はA 53、U 2、B/C/D/E/F 0。実行状態と価値は別軸であり、CI経路は静的に確認したがテスト実行・CI実績は確認していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象ファイル、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連仕様とrenderテスト: 34宣言・55生成ケースを手作業で分類。テスト・コマンド・外部接続は実行していない。

## Findings

- 報告（未検証）: 根拠・制約: WebのテストはAPIとReact render shimを使い、実ブラウザやサーバー側認可の検証ではない。仕様 requirements/05-local-runner.md:58-60 はRunnerの手動停止・再開と安全な準備状態を要求し、Webの .agents/skills/awop-web-ui/SKILL.md:10-20 は古い応答、keyboard/focus、失敗後復帰を重視する。Aは重要な利用者フローまたは安全な状態遷移に基づく判定であり、全リポジトリ中での唯一性を証明するものではない。
- 報告（未検証）: CI: package.json:16-17 のtestは tests/**/*.ts を tsconfig.test.json:13 によりコンパイルするが、直接実行は dist-test/tests/*.test.js のみ。その後 .github/workflows/ci.yml:59-71 は同じ出力ディレクトリにrender testをコンパイルし、深さ2以上の *.test.js をfindして実行する。したがって先行checkとcompileが成功し出力が残れば対象も収集される構成。tsconfig.test-render.json:10 単独のincludeは .tsx のみなので単独実行との違いに注意。CI実績や途中失敗の有無は未確認。Dは実行されないと証明できず0。実行状況とテスト価値は重複可能。
- 報告（未検証）: 基準: 提供された開始時git情報の先頭は5583733で指定baselineと整合するが、現時点のHEAD・差分はコマンド実行禁止および利用可能ツールの制約から独立確認していない。後続変更の証拠は見つかっていない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:189 A: current user menu opens on click and returns focus on Escape。閉状態から開く、aria-expandedとpanel表示、Escapeで閉じtriggerにfocusを戻す。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:246 A: logout keeps the menu open on a CSRF failure and closes it after a successful retry。CSRF失敗文言とclose/success未呼出し、再試行成功時の両callbackを検査する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:285 A: Runner disclosure loads only the current user's Runner after it is opened。開く前の未取得・非表示、開いた後の1取得と表示、非表示の旧導入UI、projectIdをencodeしたguide link、閉状態を検査する。名前と異なり他者Runnerの実データを混在させた認可検証ではない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:348 A: Runner guide link remains available while status loads。未解決取得中のaria-busy/status、導入操作を出さず正しいguideリンクを維持する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:388 A: Runner status retry keeps the guide link available。取得拒否時のエラーとリンク、retry後の2回目取得・busy表示・リンク維持を検査する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:443 A: Profile flyouts are exclusive and support ArrowRight, ArrowLeft and Escape。Project/Runnerの排他展開、左右矢印とEscapeによる閉開、focus復帰を検査する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:509 A: registration confirmation identifies the Runner and cancels without a request。対象名・影響の説明、cancelとEscapeで確認を閉じリクエストなし、focus制御を検査する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:550 A: pending removal resists duplicate confirmation and disclosure toggling, then updates to empty。対象ID、二重削除抑止、pending中disabled、開閉後の抑止、成功後の空状態維持を検査する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:616 A×5: registration failure {期待正規表現} preserves confirmation and permits retry。展開値は AUTHENTICATION_REQUIRED→/ログインし直して/u、CSRF_REJECTED→/ページを再読み込み/u、NOT_FOUND→/対象のRunnerを確認できません/u、UNAVAILABLE→/時間をおいて再試行/u、例外 raw-private-detail→同正規表現。各々メッセージ・内部詳細非表示・対象維持・成功callback未発火・再試行成功を検査。末尾2ケースは生成名が同じでも別登録。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:658 A: removing one Runner preserves the other Project-common Runner。削除対象だけ消え、別Runnerと未接続表示が残り空一覧にならないことを検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:695 A: a pending removal cannot update a replacement API or an unmounted component。API交換後の旧応答をcallbackへ反映しないことと、cleanup後のcallback抑止を検査。ただし後者は既に解決済みの同一Promiseを再使用するため、未解決中のunmountを厳密には再現しない。この部分の弱さとケース全体のA価値は別。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:750 A×5: receipt state {label} has the safe owner action。展開は PAUSED/MANUALLY_PAUSED→手動で一時停止中・再開、PAUSED/ENABLED→接続・実行準備を確認中・一時停止、OFFLINE→オフライン・一時停止、AVAILABLE/READY→利用可能・一時停止、UNCONFIGURED/SETUP_REQUIRED→初回設定を完了・操作ボタンなし。各状態の利用者表示と安全な操作選択を検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:765 A×2: Profile polls Runner availability and a pre-mutation read cannot overwrite the pause result ({outcome})。outcome=success/failureで保留中の旧poll成功・拒否を各検証し、pause結果を守り、その後のpoll正常・エラー・回復とunmount後のpoll停止も検査する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:820 A: resume uses GET version, suppresses duplicates and deletion, and remains NOT_READY。GET version 7をRESUMEに渡し重複/refreshを抑止、削除等をdisabledとし、成功後NOT_READYをAVAILABLEと誤表示しない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:850 A: 409 refetches latest state and requires a fresh explicit owner action。version 8で競合後に再取得し、自動再送せず新たなユーザー操作でversion 12を使う。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:873 A×1/U×2: 同名 failed availability mutation hides raw errors and allows retry を3登録。raw-private-detail例外はA: 詳細漏洩を防ぎ再試行成功を検査。RUNNER_AVAILABILITY.UNAVAILABLE例外とCONFLICT例外は各U: 同じgeneric文言・retryを検査するが、これらの例外文字列が構造化failureと異なる独立した契約なのか、同じfaultとして別ケースで十分なのかをこの証拠だけでは確定できない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:894 A: pending deletion blocks pause, including callbacks retained before rerender。削除中、再描画前に保持したpause/refresh callbackからのmutationとreadを防ぎ、表示もdisabledにする。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:921 A: late availability mutation cannot overwrite a new Project or Runner。Project・Runner・APIを切り替えた後の旧mutation結果で新表示を上書きしない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:949 A×5: availability rejection {message} gives Japanese recovery。AUTHENTICATION_REQUIRED→ログインし直して、ACCESS_DENIED→ページを再読み込み、CSRF_TOKEN_MISSING→ページを再読み込み、NOT_FOUND→削除済み、INVALID_REQUEST→設定・登録状態。各failureの文言、CSRFのみpauseボタンが残ること、削除が可能なことを検査。同じ生成名のACCESS_DENIED/CSRFは別登録・異なる操作結果。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:968 A: failed 409 refetch removes stale version and permits a safe GET retry。競合後GET失敗で旧操作を除去し詳細を隠し、手動GET成功で安全に復帰、勝手な再mutationをしない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:992 A: late GET after Runner replacement cannot publish old state。RunnerとAPI交換後に旧GETが返っても新Runnerの表示を保持する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1011 A: menu production path displays authoritative receipt state instead of stale list AVAILABLE。実際のmenu合成経路でlistの古いAVAILABLEより詳細取得状態を優先し、操作のtypeとaria-labelを検査する。実ブラウザではない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1033 A: explicit refresh after resume displays GET readiness and supplies the latest mutation version。再開だけではreadyとせず、明示refreshでAVAILABLEになり、後続pauseが新versionを使う。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1066 A: pending refresh excludes duplicate reads, pause and confirmed deletion before rerender。再描画前の重複refresh/pause/確定削除を抑え、関連disabledと完了後の再有効化を検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1100 A: failed explicit refresh discards the stale version and keeps refresh available for retry。失敗時の安全な文言・詳細非表示・古い操作排除、再取得成功とalert解除を検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1126 A: late explicit refresh cannot overwrite a new Project even with the same Runner and API。同Runner・同APIでProjectのみ変更し、旧refresh結果が新scopeに反映されずrefreshが利用可能なことを検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1148 A: 409 recovery holds the operation lock until its GET finishes。競合回復GETが保留中に古いrefresh callbackを含む操作を抑え、GET完了後に操作可能へ戻す。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1200 A×4: {operation} parks focus while pending and restores it after {result}。operation=一時停止/接続状態を更新 × result=success/failure。操作中containerへfocus退避、削除disabled、完了後元の操作へ戻す。shim上のfocus boundaryでありnative keyboard behaviorは検証しない。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1229 A: 409 keeps parked focus through refetch and falls back to refresh if the action disappears。競合GET中focus維持、元action消失後refreshへfocus移動。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1255 A×3: late completion never steals focus after {boundary}。boundary=moved focus/scope replacement/unmount。ユーザーがfocusを移した後、scope切替後、unmount後に旧応答がfocusを奪わないことを検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1284 A×2: initial availability recovers automatically from {code}。code=CONFLICT/UNAVAILABLE。初期一時障害でloadingを維持し250ms後再取得・正常表示、不要なエラー非表示を検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1301 A: initial availability retries are bounded and canceled on unmount。連続失敗時の合計3回と上限後の停止・エラー、unmount時の次回retry中止を検査。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1320 A: initial availability does not retry authentication failures。認証失敗を自動retryせずログイン誘導する。
- 報告（未検証）: tests/current-user/interaction.integration.test.ts:1334 A: an unexpected initial availability exception is not retried。予期しない例外を自動retryせず安全な文言を表示しprivate詳細を隠す。
- 報告（未検証）: 重複・境界: tests/current-user/render.integration.test.ts:118 は初期非表示を静的markupで検査するが :189 のclick/Escape/focus全体の代替ではない。tests/fixtures/runner-availability-browser.tsx:25-74 は合成fetchを持つfixtureであり、これ自体を自動実行される同等テストとは扱わない。B/Eを採用できる同一入力境界・結果・faultの安定代替は確認できなかった。Fの互換性・動的参照の網羅的証明はしていない。

## Follow-up

- なし
