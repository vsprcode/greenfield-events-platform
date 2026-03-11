# Auth Module

Foundation do domínio de autenticação:
- papéis base;
- matriz de permissões;
- futuro provider de sessão e guards.

Regras:
- o provider de auth não deve vazar para a UI;
- páginas usam estado de sessão e guards, não chamadas diretas ao provider;
- permissões devem ser avaliadas a partir de contratos do domínio.
