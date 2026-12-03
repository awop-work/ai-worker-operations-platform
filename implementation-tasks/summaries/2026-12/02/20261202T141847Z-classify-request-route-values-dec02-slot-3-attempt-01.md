# classify-request-route-values-dec02 実行Summary

- Task: classify-request-route-values-dec02
- Worker: slot-3
- Attempt: a210a4c2-56da-4507-b213-a2b6466cfa67
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:18:47.879Z

## 実行結果

固定コミットの対象ファイルにある実行時 export 15 個を分類し、正規の Request 作成・一覧・詳細経路と照合した。空の作成 body、識別子、認証情報の通常経路は対応箇所を確認した。旧 envelope の検証規則全体と、永続化済みセッションの異常値に対する同値性は、指定された読取範囲の証拠だけでは確定できなかった。ファイル変更や実行テストは行っていない。

## 変更Path

- なし

## 検証

- git show 26d9455:src/app/api/projects/[projectId]/requests/route-input.ts: 実行時 export は isObject、isPlainRecord、readDataProperty、hasExactDataKeys、isCallable、isSafeOpaqueIdentifier、parseRequestId、isFiniteDate、isValidSession、sessionRestoreGenerationNumber、readRouteParams、readProjectIdParam、readProjectAndRequestIdParams、readRequestJson、parseCreateBody、hasProjectContextShape の15個。RouteObject は型のみ。
- 固定コミットの object・property・callable の静的照合: 旧 route-input.ts:10-71：isObject は null 以外の object、isPlainRecord は配列以外で prototype が Object.prototype または null のものを true とする。readDataProperty は自身のデータプロパティの値を返し、それ以外や例外時は undefined。hasExactDataKeys は symbol・余分なキー・accessor を拒否し、完全一致なら true。isCallable は function のみ true。Rust の正規 POST は request_mutations.rs:265-278 で JSON Value として解析し、空 object または検証済み envelope の空 payload を受理する。JavaScript の prototype、accessor、symbol、関数、Proxy を受ける同名の単独関数は、HTTP 登録先 browser_requests.rs:620-637 とその呼出経路にはない。これらの単独関数は HTTP JSON 入力とは区別する。
- 固定コミットの ID と route params の静的照合: 旧 route-input.ts:73-87,141-190：isSafeOpaqueIdentifier は空・512 UTF-16 単位超・空白・制御文字・スラッシュ・バックスラッシュを拒否し、parseRequestId は妥当な文字列か null を返す。readRouteParams は plain context の自身の params を await し、指定キーだけを持つ文字列値の record を返し、不正時は null。readProjectIdParam は projectId または null、readProjectAndRequestIdParams は凍結した両 ID または null を返す。Rust は browser_requests.rs:547-553,583-590 と request_mutations.rs:253-261 で Path<String> を受け、request_contract.rs:74-84 の identifier で同じ長さ・空白・制御文字・区切り文字を検査し、不正なら 400 REQUEST_REQUEST_INVALID。旧 projectId は @awop/protocol/common の parseProjectId に委譲され、その実装は指定範囲外のため、全値域の同値性は未確定。Promise、余分な params プロパティ、凍結結果は旧ライブラリ境界の表現である。
- 固定コミットの JSON・作成 body・GET/POST 入口の静的照合: 旧 route-input.ts:192-204：readRequestJson は JSON 値または解析例外時 null、parseCreateBody は空の plain record のみ true。旧 route-implementation.ts:607-675,689-758 は GET で body を読まず、POST で CSRF 後に JSON を読み、空 object を受理する。production の boundary がある場合、検証済み internal envelope の空 payload も受理する（route-implementation.ts:534-563、request-production-composition.ts:818-845）。Rust の browser_requests.rs:620-625、request_mutations.rs:253-278 は同じ入口で空 object または internal envelope の空 payload を受理し、不正 JSON・その他の body を 400 にする。正常な作成は旧 route-implementation.ts:774-801、Rust request_mutations.rs:318-325,372-378 ともサーバー所有 ID を生成し 201 を返す。envelope の細かな必須項目・制限の同値性は、両 validator の定義が指定範囲外の protocol にあるため未確定。
- 固定コミットの日時・利用者・restore generation の静的照合: 旧 route-input.ts:89-139：isFiniteDate は有効な Date のみ true。isValidSession は正確な5フィールド、妥当な session/user ID、非負 bigint、有限の日時、idle <= absolute を要求する。sessionRestoreGenerationNumber は 0〜Number.MAX_SAFE_INTEGER の bigint を protocol parser に渡し、失敗時 null。旧 route-implementation.ts:200-221,731-758 は不正 session をアクセス拒否し、変換不能な generation を 503 にする。Rust browser.rs:42-49,259-271 は DB から String、i64、DateTime<Utc> の Actor を構築し、auth_store.rs:42-80 と browser.rs:282-305 で現在の session を選ぶ。作成では request_mutations.rs:299-301 が安全整数上限超を 503 にする。旧正常系試験 tests/unit/awop-09-21-c2-request-plan-control.test.ts:1814-1855 は production authentication の通常の Date・bigint・userId を確認している。Rust に旧 isFiniteDate／isValidSession と同じ汎用オブジェクト入力 API はない。DB 異常値に対する ID・日時の順序・非負性の保証は本調査では確定していない。
- 固定コミットの Project context・表示経路の静的照合: 旧 route-input.ts:206-216 の hasProjectContextShape は projectId のみの plain record かつ parseProjectId 成功なら true。route-implementation.ts:235-277 は認可結果の project・user・operation を要求値と照合し、不整合を 503 にする。Rust は browser_requests.rs:177-207 で認証 Actor と URL project を browser_roles::authorize に渡し、同ファイル:547-578 で承認済み一覧と本人の非公開一覧を返す。詳細は同:583-617 で本人の request を読む。Rust に注入された JavaScript ProjectContext の shape を検査する単独 API は見当たらない。要件 requirements/12-acceptance-scenarios.md:11-13 は本人による作成と承認後の Project 公開を規定する。
- rg --files src crates tests -g AGENTS.md -g AGENTS.override.md -g CLAUDE.md: 対象配下の追加ガイダンスファイルは見つからなかった。読取専用の静的調査のみ実施した。

## Findings

- なし

## Follow-up

- envelope の全許可形と projectId parser の全値域について結論が必要なら、固定された protocol 実装または対応する既存試験を読取範囲に追加する。
- 永続化済み session の異常値についても判定する場合は、固定コミットの DB 制約と session 状態判定を対象に、例えば idle expiry が absolute expiry より後のレコード、および不正な session/user ID の扱いを照合する。
