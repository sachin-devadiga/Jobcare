from rest_framework.permissions import BasePermission, SAFE_METHODS


def get_active_role(request):
    """Role for the current session.

    A phone number can be used for both the employee app and employer web.
    OTP login therefore issues a token carrying the requested role, so the
    same account can act as employee in one session and employer in another.
    Falls back to the account's primary role for tokenless/forced-auth
    requests (e.g. tests) and for accounts with no role claim.
    """
    user = getattr(request, 'user', None)
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    token = getattr(request, 'auth', None)
    if token is not None:
        try:
            claimed = token.get('active_role')
        except AttributeError:
            claimed = None
        if claimed in ('employee', 'employer', 'admin'):
            return claimed
    return getattr(user, 'role', None)


class IsEmployee(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return get_active_role(request) == 'employee'

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


class IsEmployer(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return get_active_role(request) == 'employer'

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return get_active_role(request) == 'admin' or request.user.is_staff

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


class RoleBasedPermission(BasePermission):
    allowed_roles = []

    def __init__(self, allowed_roles=None):
        self.allowed_roles = allowed_roles or []

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if not self.allowed_roles:
            return True
        return request.user.role in self.allowed_roles

    def has_object_permission(self, request, view, obj):
        return self.has_permission(request, view)


class IsOwnerOrAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.user.is_admin_user or request.user.is_staff:
            return True
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'employee'):
            return obj.employee.user == request.user
        if hasattr(obj, 'employer'):
            return obj.employer.user == request.user
        return obj == request.user
