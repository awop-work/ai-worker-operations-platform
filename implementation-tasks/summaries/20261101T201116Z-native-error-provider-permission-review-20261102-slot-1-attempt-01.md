# native-error-provider-permission-review-20261102 実行Summary

- Task: native-error-provider-permission-review-20261102
- Worker: slot-1
- Attempt: 466e01ae-6b76-49d6-8300-c2abbf4078a5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:11:16.221Z

## 実行結果

確認した内部の認可・監査経路は契約エラーの種別ではなく例外の発生を扱うため、ネイティブ Error に置き換えても拒否と監査の制御フローは維持できる。ただし、直接公開された関数の例外メタデータと発行元判定は変わるため、code、field、name、identity をすべて削除して診断を含む既存動作を維持できるとは判断できない。

## 変更Path

- なし

## 検証

- 静的調査のみ: 依頼の制約に従い、テスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server/provider-permission.ts:68-86 の契約エラーは固定メッセージ、code、列挙可能な field、name を持ち、src/shared/error-family.ts:6-15 の WeakSet で発行元 identity を判定する。直接呼び出し元は code・field の読み取り、JSON.stringify、String(error) や stack、isProviderPermissionContractError により違いを観測できる。src と tests の検索では同 guard の利用は定義以外に見つからなかったが、export 自体を削除すれば外部呼び出し元との互換性は変わる。
- 報告（未検証）: 観測: record parser とその create 別名は直接例外を投げる。evaluateProviderPermission／canUseProvider の legacy 経路は request 自体の不正を伝播し、record の不正は DENIED に変換する。isProviderPermissionAllowed は false、assertProviderPermissionAllowed は例外を返す。根拠: src/control-server/provider-permission.ts:413-455, 495-510, 565-624。
- 報告（未検証）: 観測: parseProviderPermissionPolicySnapshot と createProviderPermissionPolicySnapshot、および後者の別名は不正時に直接例外を投げる。evaluateProviderPermissionPolicy と別名は例外を REJECT_NO_SIDE_EFFECT に変換し、revalidateProviderPermissionPolicy と別名は不正 snapshot を REJECT_NO_SIDE_EFFECT、不正な現在の record を STOP_WAITING に変換する。根拠: src/control-server/provider-permission.ts:670-708, 713-731, 788-824, 854-922。
- 報告（未検証）: 観測: evaluateProviderExecutionAuthorization と evaluateProviderExecution は不正入力を DENIED に変換する。createProviderExecutionAuditSnapshot は拒否時に例外を投げ、Execution Provider Audit repository はそれを独自の INPUT_INVALID に変換する。task transport は認可拒否と監査 capture の失敗を ingress 拒否に変換する。根拠: src/control-server/provider-permission.ts:1043-1096、src/control-server/persistence/provider-permission/execution-provider-audit-repository.ts:290-302、src/control-server/runner-transport/task-transport.ts:1805-1832。
- 報告（未検証）: 観測: Repository と契約の code は同じ文字列だが、現在の Repository guard は code 比較ではなく発行元 identity を検査する。通常の DB record parser 例外はまず catch され INVARIANT に変換され、その後 Repository エラーとして再送出される。したがって共有 code だけを根拠に両者が同一扱いされるとは言えない。根拠: src/control-server/persistence/provider-permission-repository.ts:29-30, 84-100, 684-713, 747-752、src/shared/error-family.ts:6-15。
- 報告（未検証）: 観測: snapshot repository は入力 snapshot の parser 例外を INPUT_INVALID、永続化 record の parser 例外を INVARIANT に変換する。監査の STOP_WAITING metadata は例外 field ではなく検証済み snapshot と reason から作られる。根拠: src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.ts:352-365, 390-405, 420-457, 723-753。
- 報告（未検証）: 観測: task transport の汎用 failureDiagnostic は error.code を読み許可リストと照合するが、確認した Provider の実行認可・監査 capture 経路は契約エラーを事前に変換または catch する。直接公開関数から別の未確認の呼び出し元へ伝播する場合の診断は確定できない。根拠: src/control-server/runner-transport/task-transport.ts:317-326, 1805-1832。
- 報告（未検証）: 観測: requirements/09-interface-and-artifacts.md:154-162 と requirements/13-decisions.md:38 は現在の CLI 認証・Task 権限・binding と Provider／Adapter 記録を要求し、Project 単位の Provider 個別許可は要求しない。tests/unit/awop-09-21-c10-control-provider-policy.test.ts:42-78 は拒否、tests/unit/awop-09-06-project-scoped-owner-audit.test.ts:273-293, 296-355, 401-451 は legacy の scope、監査、STOP_WAITING を確認する。これらは契約エラーの全メタデータ互換性を証明しない。
- 報告（未検証）: 提案: 完全な診断互換性が必要なら、native Error を直接生成しても既存の message・code・field・name と発行元判定の意味を保持する。identity を削除する場合は guard の公開契約を変更する判断が必要であり、code のみで代替すると同値の Repository エラーと区別できない。完全なメタデータ削除は、対象の直接呼び出し元と診断契約の変更を別途確認した上で行う。
- 報告（未検証）: 提案: 変更時は不正 request／record／snapshot の直接例外と JSON・文字列表現、発行元 guard と Repository エラーの識別、legacy の DENIED／REJECT_NO_SIDE_EFFECT／STOP_WAITING、C10 の DENIED と ingress 拒否、監査 capture の拒否と永続 record の INVARIANT 変換を検証する。

## Follow-up

- 公開された直接呼び出し関数やエラー guard を、指定された src・tests 以外の利用側が参照していないか確認する。指定範囲外のため本調査では確認していない。
- 診断互換性の対象に直接例外の code・field・name・文字列表現・発行元 guard を含めるか決定する。
