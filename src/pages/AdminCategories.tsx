import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Pencil, Trash2, ImageIcon } from 'lucide-react';
import { useCategories, Category } from '@/contexts/CategoryContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

const AdminCategories = () => {
  const { categories, addCategory, deleteCategory, updateCategory } = useCategories();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    path: '',
    image: '',
    bannerImage: ''
  });
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddCategory = () => {
    if (!formData.name || !formData.image || !formData.bannerImage) {
      return;
    }
    
    const path = `/category/${formData.name.toLowerCase().replace(/\s+/g, '-')}`;
    
    addCategory({
      name: formData.name,
      path: path,
      image: formData.image,
      bannerImage: formData.bannerImage
    });
    
    setFormData({ name: '', path: '', image: '', bannerImage: '' });
    setOpen(false);
    toast.success(`Category "${formData.name}" has been added`);
  };

  const handleEditClick = (category: Category) => {
    setCurrentCategory(category);
    setFormData({
      name: category.name,
      path: category.path,
      image: category.image,
      bannerImage: category.bannerImage
    });
    setEditOpen(true);
  };

  const handleUpdateCategory = () => {
    if (!currentCategory) return;
    if (!formData.name || !formData.image || !formData.bannerImage) {
      return;
    }

    const path = `/category/${formData.name.toLowerCase().replace(/\s+/g, '-')}`;
    
    updateCategory(currentCategory.id, {
      name: formData.name,
      path: path,
      image: formData.image,
      bannerImage: formData.bannerImage
    });
    
    setEditOpen(false);
    setCurrentCategory(null);
    setFormData({ name: '', path: '', image: '', bannerImage: '' });
    toast.success(`Category "${formData.name}" has been updated`);
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete the "${name}" category?`)) {
      deleteCategory(id);
      toast.success(`Category "${name}" has been deleted`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow py-10">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold">Category Management</h1>
              <p className="text-gray-600 mt-1">
                You are viewing categories created by your account. Each admin manages their own categories.
              </p>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="bg-joy-red hover:bg-joy-red/90">
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Category
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add New Category</DialogTitle>
                  <DialogDescription>
                    Create a new category with an icon and banner image
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Category Name</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. Laptops"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="image">
                      Icon Image URL
                      <span className="text-sm text-muted-foreground ml-2">(Square format recommended)</span>
                    </Label>
                    <Input
                      id="image"
                      name="image"
                      value={formData.image}
                      onChange={handleInputChange}
                      placeholder="https://example.com/icon.jpg"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="bannerImage">
                      Banner Image URL
                      <span className="text-sm text-muted-foreground ml-2">(Wide format recommended)</span>
                    </Label>
                    <Input
                      id="bannerImage"
                      name="bannerImage"
                      value={formData.bannerImage}
                      onChange={handleInputChange}
                      placeholder="https://example.com/banner.jpg"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button className="bg-joy-red hover:bg-joy-red/90" onClick={handleAddCategory}>Add Category</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={editOpen} onOpenChange={setEditOpen}>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Edit Category</DialogTitle>
                  <DialogDescription>
                    Update category information and images
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="edit-name">Category Name</Label>
                    <Input
                      id="edit-name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-image">
                      Icon Image URL
                      <span className="text-sm text-muted-foreground ml-2">(Square format recommended)</span>
                    </Label>
                    <Input
                      id="edit-image"
                      name="image"
                      value={formData.image}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit-banner-image">
                      Banner Image URL
                      <span className="text-sm text-muted-foreground ml-2">(Wide format recommended)</span>
                    </Label>
                    <Input
                      id="edit-banner-image"
                      name="bannerImage"
                      value={formData.bannerImage}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                  <Button className="bg-joy-red hover:bg-joy-red/90" onClick={handleUpdateCategory}>Update</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Your Categories</CardTitle>
            </CardHeader>
            <CardContent>
              {categories.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-500 mb-4">You haven't created any categories yet.</p>
                  <Button 
                    className="bg-joy-red hover:bg-joy-red/90"
                    onClick={() => setOpen(true)}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Category
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Icon</TableHead>
                      <TableHead>Banner</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((category) => (
                      <TableRow key={category.id}>
                        <TableCell className="font-medium">{category.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="w-10 h-10 overflow-hidden rounded">
                              <img 
                                src={category.image} 
                                alt={`${category.name} icon`} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                                }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="w-20 h-10 overflow-hidden rounded">
                              <img 
                                src={category.bannerImage} 
                                alt={`${category.name} banner`} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                                }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleEditClick(category)}
                              title="Edit category"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleDeleteCategory(category.id, category.name)}
                              title="Delete category"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminCategories;
