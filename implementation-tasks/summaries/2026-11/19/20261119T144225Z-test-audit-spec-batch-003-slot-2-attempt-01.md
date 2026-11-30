# test-audit-spec-batch-003 実行Summary

- Task: test-audit-spec-batch-003
- Worker: slot-2
- Attempt: e56bbb23-4429-4c90-8e09-1dd0ec64e32b
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-19T14:42:25.909Z

## 実行結果

静的監査のみ。対象は test 宣言29箇所、登録される実行時ケース33件。主分類は A 24、U 9、B/C/D/E/F 0。A は当該観測境界で重要な安全・運用契約を検出する暫定判断であり、全リポジトリに同等テストがないという証明ではない。U は価値や重複の判定に追加証拠が必要なケース。実行状態と価値の分類は別軸で重なり得る。

## 変更Path

- なし

## 検証

- 静的読取: 対象 test、package.json、tsconfig、両 deployment workflow、関連 requirements と正式 Ticket: 完了。テスト・コマンド実行および外部接続なし。

## Findings

- 報告（未検証）: 実行経路: package.json:17 と tsconfig.deployment-tests.json:4 で対象をコンパイルし deployment の *.test.js を node --test に渡す。 .github/workflows/deploy-staging.yml:4 と :31-50、.github/workflows/deploy-production.yml:4 と :31-50 は該当パスの PR および手動実行で validate ジョブを定義する。self-hosted runner、依存導入および先行 check 成功が前提で、実際の CI 実行・成功は確認していない。対象内に skip 条件は見当たらず D とする根拠はない。
- 報告（未検証）: 生成: scripts/deployment/migration-verification.test.ts:154-157 の2組は (run-local-migration-verification, AWOP_DEPLOYMENT_MIGRATION_TEST_OPT_IN) と (run-local-application-compatibility, AWOP_DEPLOYMENT_COMPATIBILITY_TEST_OPT_IN)。各組が :158、:172、:182、:197 の4 test を登録し計8件。配列の第3要素は分割代入されずテスト名・期待値には使用されない。以下の内部ループは別 test 登録ではない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:28 A — loopback と専用名・public schema の受理、ポート等の解析、資格情報非返却、別の成功入力を検査。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:43 A — remote host、専用名そのもの、不適切名、private schema、余分な query を拒否し、入力と秘密の非露出、2種類の名前に対する理由を検査。5 URL は1ケース内。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:64 A — 完全一致の DB 名確認を許し末尾空白・別名を拒否。破壊的 reset の誤対象防止。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:71 A — Prisma 起動失敗で汎用失敗を返し接続情報を漏らさない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:80 A — 8段階それぞれの失敗、final-result、final-throw、temporary-throw、none の計12内部パターン。以降停止、最終 schema cleanup と一時 cleanup、終了コード、成功表示、cleanup 異常の安全な警告と秘密非表示を検査。具体的 mock 呼び順 assertions も含むが cleanup と失敗停止の価値が主。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:158 A — run-local-migration-verification CLI reports invalid arguments without connecting: 子プロセス終了1、stdout空、usage。接続しないことを直接監視する assertion はない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:158 A — run-local-application-compatibility CLI reports invalid arguments without connecting: 同じ終了・usage 検査。接続の直接監視はない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:172 A — run-local-migration-verification CLI reports missing opt-in without connecting: 空環境で終了1、stdout空、専用 opt-in 名を含む拒否。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:172 A — run-local-application-compatibility CLI reports missing opt-in without connecting: 対応する専用 opt-in に対して同じ拒否。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:182 A — run-local-migration-verification CLI reports an unsafe database target without connecting: remote URL を指定し終了1、stdout空、loopback 要求の stderr を検査。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:182 A — run-local-application-compatibility CLI reports an unsafe database target without connecting: 同一 remote URL 境界を別 CLI で検査。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:197 A — run-local-migration-verification CLI reports a missing dedicated database URL without connecting: opt-in 有効・専用 URL 不在で終了1、stdout空、専用 DB 要求。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:197 A — run-local-application-compatibility CLI reports a missing dedicated database URL without connecting: 別 CLI で同じ専用 URL 要求。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:211 A — 存在しない source に対する checkout、commit order、tree、Prisma runtime の各 sanitized refusal。複数関数の異なる失敗境界。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:222 A — compatibility checkout 検証の Git 失敗が出力・接続情報を抑制した stage と終了コードを返す。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:230 A — opt-in は yes のみ受理、TAP 要約は1成功・skipなしを受理し1 skipを拒否。名前が示す dedicated database の実際の検査自体はこのケースの assertion にない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:244 A — compatibility 失敗に stage と exit code を含め、URL・秘密を含む語・改行を拒否し、exit code 不明を表す。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:252 A — 子プロセス失敗出力の秘密を抑制し、成功出力は返す。別の実 process 境界。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:263 A — fixture guard 変更と期待 seed 欠如の2入力に対し拒否してファイルを変更しない。内部ループは2ケース登録ではない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:277 U — 固定 commit、確認呼出し、compile・alias rewrite・Prisma・特定 test 実行、seed 状態、一時領域削除を文字列正規表現で検査。安全上重要な要素と実装形式が混在し、実際の動作・同等代替を証明しないため保留。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:291 A — migration 追加を許可、過去 migration の削除・順序変更と checksum 変更を拒否する契約。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:307 A — 一時 Git commit から multi-file Prisma schema と migration を実 export し内容、README 除外、checksum、0600 を検査。実 Git・ファイル境界を検証し、他に同一境界の代替は確認できていない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:356 U — prior/target validate と確認のソース上の順序を検査。:80 の stage fixture は確認順を観測しないため同等代替ではない。表記変更に脆く、実際の誤 reset 防止をどこまで検出するか保留。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:374 U — staging workflow における control-plane build:web 分岐、別 build 禁止、Linux amd64 Docker 実行の文字列を検査。実 build を実行しないため契約と実装詳細の寄与は未確定。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:391 U — remote preflight/deploy の2ファイルに OAuth credential 名と代入文字列が存在することを確認。認証動作や欠落時拒否は実証しない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:404 U — workflow 中の sourceReleaseId、artifactDigest、結合形式を文字列照合。実 artifact identity の振る舞いや同等検査は未確定。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:416 U — 特権 tree 検査が service-user validation より先であるソース順と旧条件の不在を確認。権限動作自体は未実行。正式 Ticket AWOP-10-02-C0:49-51 は保護 tree の権限確認の必要性を示すが、この文字列テスト自体の代替可能性は未確認。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:429 U — staging workflow が Prisma multi-file directory を指定し単一 schema file を指定しないことを文字列で確認。AWOP-10-02-C0:15-17 に実障害と要件の根拠があるが実行結果の検証ではない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:435 U — package/deploy/cleanup の順、直接 deploy、artifact round trip や別 deploy job の不在を文字列検査。運用上必要な結果と特定構造の区別に追加証拠が必要。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:454 U — remote deploy の Prisma validate と status が schema directory を使い status が4箇所であること、旧 file 指定の不在を文字列検査。directory の必要性は AWOP-10-02-C0:15-17 に根拠があるが、正確な4回という内部実装への依存も含む。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:461 A — migration CLI の opt-in 不在、空・大文字・true・末尾空白拒否、URL 非露出、yes の場合次の usage 境界まで進むこと。:172 の片方と不在拒否は部分的に重複するが、このケースの全入力・出力は一致しない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:494 A — compatibility CLI の opt-in 不在時の秘密非露出と、opt-in 有効でもアプリ用 DATABASE_URL への fallback をせず専用 URL を要求すること。checkout 読取や接続が発生しないこと自体は直接監視していない。
- 報告（未検証）: scripts/deployment/migration-verification.test.ts:528 A — migration CLI でアプリ用 DATABASE_URL のみの場合、専用 URL を要求しその値を出力しない。:197 の URL 不在とはアプリ用 URL が存在する入力境界が異なる。
- 報告（未検証）: B/E は同じ入力境界・観測結果・故障を検出する具体的代替が確認できないため付与しない。C は正規表現の脆さだけでは重要な運用契約の価値を否定できず、混合ケースを U とした。F は互換性・動的参照を含む廃止の証拠がない。
- 報告（未検証）: 基準 commit 9ce6c95782272b3110f01dba66837512eb1d3738 は提示された開始時情報では短縮値が一致するが、現在の HEAD・作業差分は独立確認できていない。以後の変更がないとは断定しない。

## Follow-up

- U 9件は、実行ベースの代替テストとその同一故障検出を個別に照合し、正規表現に含まれる重要な契約と構造固定を分けて判断する。
- 基準 commit に対する現在の HEAD と対象ファイル差分を、読み取り可能な Git 手段で確認する。
