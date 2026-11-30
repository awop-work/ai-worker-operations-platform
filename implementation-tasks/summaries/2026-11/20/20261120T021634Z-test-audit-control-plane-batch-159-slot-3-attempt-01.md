# test-audit-control-plane-batch-159 実行Summary

- Task: test-audit-control-plane-batch-159
- Worker: slot-3
- Attempt: 0b92f170-50b5-4ec6-89b7-2f8f16bd090b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:16:34.081Z

## 実行結果

静的調査による一次分類は、登録宣言18件・通常のCI環境で想定されるランタイムテスト18件：A 13、U 5、B/C/D/E/F 各0。ループはテスト登録ではなく単一テスト内の複数入力・複数検査である。Aは調査範囲内で同一境界・結果・故障を検出する安定した代替を確認できず、重要な構成・安全境界を検査するという判断であり、全リポジトリでの唯一性の証明ではない。実行状況と検出価値は別軸で重なり得る。テストや外部接続は実行していない。

## 変更Path

- なし

## 検証

- 静的読取：対象3テスト、package.json、CI workflow、テスト発見・DB gate除外、関連requirements／ticketおよびMailpit adapter: 完了。テスト実行・ネットワーク接続なし。実際のCI結果、実サービス境界および完全な現在HEADは未検証。

## Findings

- 報告（未検証）: CI入口：.github/workflows/ci.yml:3-5,33-39 のPR／手動実行のcheckが npm run check を呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-55,71-85,98-125 により3ファイルはビルド・発見対象。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationのみなのでunitは対象外。これは静的な実行経路であり、実際のCI成功や完走を示さない。CI startupファイルの tests/unit/awop-ci-database-startup.test.ts:82-85 は AWOP_CI_FAKE_DOCKER=1 ならfakeDockerに分岐し登録しないが、workflowはこの値を設定しておらず、CI側で必ず条件不成立とはいえない。
- 報告（未検証）: 基準headは指定された 926772ffe2e8b13644de942190671860012db6c7。提供された開始時git情報の短縮HEAD 926772f は整合するが、現在の完全なHEADや調査中の変更はツール制約により検証していない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:96 — A：Web serviceのloopback bind、実行主体、DB非依存、secret／artifactアクセス不可、restartおよび共通hardeningをテキストで検査。仕様根拠はspec/implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-11-staging-services.md:30-37,52-56。systemd実稼働の証明ではない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:111 — A：Control Plane単一service、loopback、OAuth credential存在ゲート、PostgreSQL After/WantsとRequires否定、共通restart／hardeningを検査。同ticket:32-37。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:139 — A：PostgreSQL loopbackとポート、Caddy経由のDB／artifact非公開および両アプリへのproxyを検査。同ticket:32,45,55。実ネットワーク到達性は未検査。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:152 — A：独立service users、配置owner/group/mode、secret 0700、artifactディレクトリおよび広すぎるchmod/chownの禁止を検査。同ticket:35-36。shell実行後のOS権限は検証しない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:174 — U：runbookのUbuntu 26.04、旧24.04の不在、PostgreSQL 16／PGDGを検査。spec/requirements/13-decisions.md:129-133に決定の根拠はあるが、文書文字列検査がAの必須検出か、別の検証で置換可能かは未確認。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:181 — U：runbookのOAuth必須説明とenvのcredential名を検査。実際の起動可否は検査しない。:111のExecStartPre検査とは対象・結果が異なるためBとはしない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:194 — A：7 Safety Worker初期値、runbook掲載、旧queue設定不在、起動拒否と永続化の記述を検査。spec/requirements/13-decisions.md:143-157の固定値に対応。production runtimeの実際の起動拒否や永続化を実証するテストではない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:215 — A：公開されるenv examplesのURL・credential参照・telemetry設定と、代表的な秘密値パターン非混入を検査。spec/requirements/13-decisions.md:139のsecretをrepositoryへ保存しない境界に関連。regexが全秘密形式を検出するとは限らない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:235 — U：diagnostics専用ユーザー、固定バージョン指定、専用prefix、service userへのusermod禁止の文字列を検査。安全性に関係するが、実行時の権限分離や他の検査との代替関係は未確認。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:245 — A：diagnostics wrapperの専用ユーザー・環境クリア、read-only／on-request設定、secretアクセスに関する指示を検査する安全境界。静的テキストのみで実際のsandboxや秘密漏洩防止を保証しない。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:257 — U：journald永続化、capture対象、格納先、redaction対象語、secret直接cat/cp禁止の文字列を検査。語の存在は実際のredactionの成功を保証せず、対象全体の必須性や代替は不明。
- 報告（未検証）: tests/unit/awop-10-11-staging-services-config.test.ts:276 — U：setup-diagnostics.sh、capture.sh、awop-codex の3ファイルに bash -n を行いsyntax errorを検出。1登録テスト内の3反復であり3テストではない。lint等による同一shell構文境界の代替は確認していない。
- 報告（未検証）: tests/unit/awop-ci-database-startup.test.ts:85 — A：fake Docker healthy入力でstartup shellを実行し、正常終了、container runが1回、volume操作なし、loopback専用接続の公開を検査。.github/actions/setup-database-integration/action.yml:44-79のCI起動フロー。Dockerそのものの正常性は未検証。
- 報告（未検証）: tests/unit/awop-ci-database-startup.test.ts:93 — A：fake Dockerのdisk-fullログ／未ready入力で、volume操作を行わず1回のrun後に失敗し診断を出すことを検査。実Docker disk-fullではなく、.github/actions/setup-database-integration/action.yml:75-88の失敗経路を模擬。
- 報告（未検証）: tests/unit/awop-mailpit-invite-mail.test.ts:55 — A：mock fetchでMailpit送信先・redirect禁止・payloadのキー／宛先、招待URLと確認コードの内容分離、project名の非送信を検査。src/control-server/invite/mailpit-invite-mail-adapter.ts:16-42の重要なローカル招待フロー／情報境界。実Mailpit送信は検査しない。
- 報告（未検証）: tests/unit/awop-mailpit-invite-mail.test.ts:77 — A：adapter URL検証の5入力を単一テスト内で反復し拒否を検査：外部HTTPS、外部HTTP、userinfo付きlocalhost、localhostの別path、query付きlocalhost。各入力は別登録ではない。src/control-server/invite/mailpit-invite-mail-adapter.ts:8-14。
- 報告（未検証）: tests/unit/awop-mailpit-invite-mail.test.ts:83 — A：production設定とリモートdevelopment設定という2環境でproduction runtime ownerがlocal Mailpit設定を拒否し固定メッセージを返すことを検査。2環境は1登録テストの複数アサーション。
- 報告（未検証）: tests/unit/awop-mailpit-invite-mail.test.ts:115 — A：HTTP 429本文、request例外、期待外れJSONの3入力それぞれで固定エラーだけを返すことを検査。src/control-server/invite/mailpit-invite-mail-adapter.ts:30-37。単一テスト内の3反復であり、エラー以外のログ出力経路を網羅するものではない。
- 報告（未検証）: 動的登録パラメータはなし。テスト内部の追加反復は上記に加え、tests/unit/awop-10-11-staging-services-config.test.ts:65-94の共通hardening 10設定をWeb／Control Planeの各テストで検査し、:194-208でLiveness concurrency=2／batch=50、Cancel concurrency=2／batch=10、Result concurrency=2／batch=20、Safety poll interval=100の7設定を検査する。これらはランタイムケース数を増やさない。
- 報告（未検証）: B/Eは一致する別テスト・境界を確認できず採用しない。Dは対象が通常CIで発見され得て、各テストに意味ある失敗を検出するアサーションがあるため採用しない。C/Fも低価値または廃止・到達不能を断定できない。静的構成テストの検出限界と実行条件の分岐は、分類とは独立して記載した。

## Follow-up

- Uの5件について、運用文書・diagnosticsの現行正式要件と同一故障を検出する代替検査の有無を照合する。
- 正確なbaseline一致とCI実行実績が必要なら、読み取り専用のGit HEADおよび承認済みCI結果を別途確認する。
