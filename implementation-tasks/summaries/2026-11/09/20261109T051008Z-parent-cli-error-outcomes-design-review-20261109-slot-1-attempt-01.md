# parent-cli-error-outcomes-design-review-20261109 実行Summary

- Task: parent-cli-error-outcomes-design-review-20261109
- Worker: slot-1
- Attempt: 4b9aba34-108b-4cd9-adb2-49f15e67268a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T05:10:08.819Z

## 実行結果

読み取り専用で分類と cleanup の伝播を追跡した。最小の安全策は、信頼済みの分類を明示的な結果として境界で渡し、分類を必要としない内部失敗には通常の Error を使うこと。任意の Error.message や外部由来の reasonCode による分類は避ける。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 指定された Runner の Parent CLI fixture、実際の呼出元とテスト、および指定 Ticket・要件の読み取り: 実施。Runner 内の nested AGENTS.md、AGENTS.override.md、CLAUDE.md は検索上見つからなかった。
- テスト、DB、loopback、Git 操作、ブラウザ、外部接続: 契約に従い未実行。実動作や現在の環境の成功は確認していない。

## Findings

- 報告（未検証）: 観測: tests/integration/parent-cli-task-gate/parent-cli-production-entry.ts:220 の safeFailure は Error に任意の文字列 reasonCode を付与する。固定値のほか、有限の HTTP 状態や操作名から組み立てた値もある。同ファイル:252 の safeReason は既知の loopback・composition・fixture 分類を先に処理する一方、その他の Error の非空 reasonCode をそのまま返す。外部例外のプロパティが秘密値や偽の分類を含む場合、出力に流れるリスクがある。
- 報告（未検証）: 観測: tests/integration/parent-cli-task-gate/parent-cli-production-fixture.ts:295 の fixtureUnavailable は code を、:315 の fixtureFailure は code と有限リストの reasonCode を Error に付ける。両 guard は構造的なプロパティ検査であり、同じ値を持つ外部オブジェクトを区別できない。Reflect.get の getter が例外を投げる可能性もある。失敗理由の有限リストは秘密を含む任意文字列を拒むが、出所の真正性は保証しない。
- 報告（未検証）: 観測: fixture 内では Prisma 読込・生成・接続、seed、権限・session の否定系、resume、会話検証などがこれらを生成・再分類する。:362 の preserveFixtureFailureWithCleanup は既知の主因を保持して cleanupReasonCode を追加し、未知の主因には stage 別の固定 fallback を使う。:2144 の fixture 構築失敗時も同じ経路を通る。:1228 の cleanup は共有 DB では fixture 行を対象にし、同時実行をまとめ、失敗後は再試行可能。isolated schema では database.close に削除を委ねる。
- 報告（未検証）: 観測: database.close は composition 停止、scoped client 切断、schema 削除を順に試み、原則として最初の有限失敗を保持する（parent-cli-production-fixture.ts:704）。ただし admin の最終 disconnect 失敗は既存の主因を上書きし得る。open 時の失敗処理では disconnect・schema 削除失敗を抑制している（:724）。これらは現状の限界であり、例外表現の置換時に追加で失われないようにする必要がある。
- 報告（未検証）: 観測: entry の runClient は fixture／composition unavailable を UNEXECUTED、その他を FAIL とし、fixture cleanup 等の失敗を cleanupReasonCode に付ける（parent-cli-production-entry.ts:1824）。withCleanupFailure は PASS のみ FAIL に変更し、既存 FAIL／UNEXECUTED を維持する（:359）。外側では loopback unavailable が SKIP、fixture／composition unavailable が UNEXECUTED、その他が FAIL。HTTPS または database の close 失敗は全体を FAIL にする（:1956）。全 client PASS でも全体は INCOMPLETE で、直接実行時は JSON を stdout に出し、INCOMPLETE のみ exit 0 とする（:1911、:2013）。
- 報告（未検証）: 観測: callbacks からの失敗は parent-cli-runner-http.ts:489 の safeFailureReason でも消費される。ここは coordinator の既知 code を優先し、その他の own reasonCode は形式検査だけで採用する。resultForFailure は特定 reason を UNEXECUTED、その他を FAIL にし、entry は gate の status・reasonCode を client 結果にコピーする。entry 内の timeout 再分類と finalizer claim の catch も reasonCode を直接検査するため、factory の単純置換だけでは分類や理由が失われる。
- 報告（未検証）: 提案: 変更対象は parent-cli-production-fixture.ts、parent-cli-production-entry.ts、必要な callback 境界の parent-cli-runner-http.ts、および対応する parent-cli-production-entry.test.ts／parent-cli-runner-http.test.ts に限定する。fixture の公開内部 API は成功値または { kind: 'unavailable' | 'failure', reasonCode, cleanupReasonCode? } の discriminated result に変更し、既存の構築・cleanup・close の主因と副次失敗を結果として渡す。信頼されない例外は捕捉地点で固定 fallback に変換する。entry 側の待機 timeout はローカルな明示結果で区別し、単に中断させるだけの箇所には new Error を使う。runner HTTP callback をまたぐ理由は明示結果にするか、その境界専用の信頼された同一性を保持し、文字列 message の照合を使わない。
- 報告（未検証）: 提案上の注意: 全ての Promise API を一度に結果型へ広げる必要はない。特に status を決める unavailable、有限 fixture reason、cleanup、entry と runner HTTP 間の理由だけを明示的に運び、他は捕捉地点で固定 FAIL に畳む。既存の UNEXECUTED と cleanupReasonCode の組合せ、先着 cleanup 理由、両 client 分の結果、finally 内の停止・切断・一時領域削除を保持する。既存の構造的 guard を置き換えるため、同じ code を偽装する外部例外が UNEXECUTED や安全な理由として採用されないことを検証する。
- 報告（未検証）: 既存の有意な局所テストは parent-cli-production-entry.test.ts:69 の有限理由、:127 の主因と cleanup、:202 の HTTP 応答の秘密値除外、:266 の未実行と接続情報非漏えい、parent-cli-runner-http.test.ts の未実行・理由伝播、parent-cli-task-gate.test.ts の結果検証。変更後はこれらを実際の結果境界に合わせ、偽装 reasonCode、未知の秘密を含む例外、主因と cleanup の同時失敗、PASS 後の cleanup 失敗、SKIP／UNEXECUTED を追加確認する。既存の構造的な偽オブジェクトを受け入れるテストは、信頼境界に合わせて更新する。
- 報告（未検証）: 最終確認は型検査と対象テストの後にまとめて、専用 local awop_test の隔離 schema による実 DB／cleanup、実 loopback HTTPS の開始・停止と分類、対象のローカル Git 通知・照合テストを実施する。ブラウザが必要な実経路は別途その実行結果を記録する。CI の .github/workflows/ci.yml:105 は integration glob を実行し skip を拒否するが、実 DB・ブラウザ・実 GitHub や実 Provider の成功をそれだけで証明しない。Ticket の過去の合成 Git 副作用 Port の成功も実 Git 操作の証拠ではない。

## Follow-up

- 実装時には、cleanup 失敗を伴う UNEXECUTED の現行表示を維持するか、全体も FAIL に変更するかを仕様上の別判断として扱う。現在の直接実行はどちらも exit 1 だが、分類自体は異なる。
- DB open 途中の cleanup 失敗抑制と admin disconnect による主因上書きを今回の変更に含めるかは未決。表現変更だけで現状より情報を失わないことを最低条件とする。
