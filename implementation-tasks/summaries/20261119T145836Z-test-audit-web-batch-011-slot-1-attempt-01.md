# test-audit-web-batch-011 実行Summary

- Task: test-audit-web-batch-011
- Worker: slot-1
- Attempt: 570f4a12-4344-406f-98e0-94c77f66028d
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:58:36.051Z

## 実行結果

静的監査の結果、test宣言18件、登録時の実行ケース18件。A 16件、U 2件、B/C/D/E/F 0件。ループはすべて個々のtest本体内の反復であり、追加のruntime test登録ではない。テスト実行はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連テストと要件: 完了。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17の通常testはdist-test/tests直下のみ対象。ただし.github/workflows/ci.yml:59-71は先にnpm run checkでtsconfig.test.json:13のtests/**/*.tsをコンパイルした後、dist-test/tests配下の深さ2以上の*.test.jsをfindしてnode --testへ渡すため、対象2ファイルはいずれも収集対象。前段のlint/typecheck/test/build成功、依存導入成功等が前提であり、実際のCI結果は未確認。tsconfig.test-render.json:10はtsx追加コンパイル用で、先のtsコンパイルを置き換えるものではない。
- 報告（未検証）: 実行状態と価値は別軸: CIの実行対象であることはテストの価値を保証せず、逆も同様。Dに必要な常時未実行条件や無意味な全assertionは確認されていない。decision-modalの順方向TabではpreventDefaultだけを検査し、移動先focusは検査しないため、その部分の検出力には限界がある。
- 報告（未検証）: 基準: .git/refs/heads/developは5583733c9cd364f7ea29028c2b09e6de6e3f7992で指定baselineと一致。作業ツリー変更の有無はgit statusの開始時スナップショット以外では検証していない。
- 報告（未検証）: tests/project-dashboard/api.test.ts:227 A — 読取不可artifactの除外、最新artifact、Draft PR、overview、evidence、Map、統合確認、Map承認の各投影値を検査。複数契約を1ケースで検出し、個々のassertionを別テストと数えない。可視性制御はサーバ認可の代替ではない。
- 報告（未検証）: tests/project-dashboard/api.test.ts:255 A — canView='yes'とvisible='yes'の2入力についてそれぞれparseTaskが拒否することを検査。1登録、2反復。
- 報告（未検証）: tests/project-dashboard/api.test.ts:263 A — Draft PRのjavascript URL、issues URL、番号不一致、番号0、別projectの5入力に対し識別可能なエラーを検査。1登録、5反復。安全なリンクおよびproject境界を対象とする。
- 報告（未検証）: tests/project-dashboard/api.test.ts:282 A — 本番形状のMap Change Approvalについてgate/version/approver/evidenceを保持しrawProposalとrawLogを投影外にすることを検査。仕様側requirements/12-acceptance-scenarios.md:147-151およびrequirements/13-decisions.md:21参照。
- 報告（未検証）: tests/project-dashboard/api.test.ts:313 A — task側evidenceが空で、承認側evidenceがIDだけの不完全な投影を拒否する。
- 報告（未検証）: tests/project-dashboard/api.test.ts:322 A — dashboard側optional Mapの状態とtask側Map baseline IDが同時に保持される読み取り契約を検査。
- 報告（未検証）: tests/project-dashboard/api.test.ts:341 A — CONFIRMED時のserver selectedCandidate形状を正規化し、状態、候補、選択ID、4種のrequiredEvidenceを保持する。
- 報告（未検証）: tests/project-dashboard/api.test.ts:373 A — confirmation snapshotのcontentIdentifierがdigestでない場合の拒否を検査。
- 報告（未検証）: tests/project-dashboard/api.test.ts:387 A — mock client境界で統合確認GET後のPOST path、候補・evidence・取得versionのbody、CSRFを検査。実際のHTTPやサーバ認可は検証しない。順序自体より取得versionのmutationへの引継ぎが契約上の意義。
- 報告（未検証）: tests/project-dashboard/api.test.ts:437 A — CSRF不在でCSRF_TOKEN_MISSINGとなりPOSTしないことを検査。実際のサーバ側CSRF検証ではない。
- 報告（未検証）: tests/project-dashboard/api.test.ts:467 A — project一覧のHTTP 401と403をUNAUTHENTICATEDに変換する2反復。1登録。
- 報告（未検証）: tests/project-dashboard/api.test.ts:485 A — project作成の名前trim、POST path/body、CSRF、返却projectのparseを検査。mock clientを利用。
- 報告（未検証）: tests/project-dashboard/api.test.ts:530 U — 普通のErrorのcauseやmessageからdashboardエラーを誤認しない2 assertion。内部エラー識別の詳細と外部に必要な安全境界の関係、および同一故障を検出する代替が十分確認できない。
- 報告（未検証）: tests/project-dashboard/api.test.ts:535 A — 確認操作のエラーを安全コードACCESS_DENIEDに写し、元objectと追加privateDetailを転送しないことを検査。
- 報告（未検証）: tests/project-dashboard/api.test.ts:550 A — 統合確認GETのHTTP statusから安全コードへの変換を検査。1登録、6反復: 400→REQUEST_INVALID、403→ACCESS_DENIED、404→NOT_FOUND、409→CONFLICT、422→EVIDENCE_REQUIRED、500→UNAVAILABLE。POST失敗時の網羅は示さない。
- 報告（未検証）: tests/project-dashboard/api.test.ts:563 U — dashboard/task読取の503時REQUEST_FAILEDと予期せぬ例外の同一性維持を検査。1登録、2 mode（failure/unexpected）×2 read（getDashboard/getTask）=4反復。汎用message・例外同一性が公開契約か内部詳細か、同一境界の代替有無は未確定。
- 報告（未検証）: tests/project-dashboard/api.test.ts:582 A — getTaskの成功応答が別project IDを含む場合にPROJECT_SCOPE_MISMATCHを伝播する。requirements/02-project-access.md:113-117のproject分離に関係するが、実サーバ認可の証明ではない。
- 報告（未検証）: tests/project-dashboard/decision-modal.interaction.test.ts:74 A — shimでdialogのTab折返し、Escape伝播停止・close・triggerへのfocus復帰を検査。1登録。ループはfirst+Shift→last、dialog外+Tab→first、dialog外+Shift→lastの3反復で、それに先立つlast+TabケースはpreventDefaultのみを検査。実ブラウザのfocus動作ではなくhandlerの模擬呼出し。
- 報告（未検証）: B/Eの候補を断定しない: tests/project-dashboard/render.integration.test.tsx:124-165は同じmodalをレンダリングするが、対象のkeyboard handler、入力条件、観測結果まで一致する代替とは確認できない。対象ケースは実ネットワーク等の高コスト境界でもない。Fについて互換性・動的参照を含む到達不能の証拠なし。

## Follow-up

- Uの2ケースについて、エラー識別・例外同一性が利用側の明示的契約かを確認し、同一入力・観測結果・故障を検出する代替がある場合に再分類する。
- 必要なら実ブラウザまたはDOM環境で順方向Tabの実際のfocus移動を別途検証する。
