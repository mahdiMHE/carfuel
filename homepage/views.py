from django.shortcuts import render

# Create your views here.
def index_python(request):
    return render(request, 'index.html')

def index_fuel(request):
    return render(request, 'index_fuel.html')